import { ProgrammingLanguage, Verdict } from '@prisma/client';
import { prisma } from '../config/prisma';
import { AppError } from '../utils/errors';
import { executeWithJudge0, isJudge0Configured, normalizeOutput } from './judge0.service';
import { advanceQuests, awardXP, evaluateAchievements } from './xp.service';

export interface EvaluateProblemResult {
  submissionId: string;
  verdict: Verdict;
  passedCases: number;
  totalCases: number;
  executionMs: number | null;
  memoryKb: number | null;
  compileOutput: string | null;
  stderr: string | null;
  xpAwarded: number;
  failedCaseSummary?: {
    caseNumber: number;
    isHidden: boolean;
    input?: string;
    expectedOutput?: string;
    actualOutput?: string;
  };
}

export async function evaluateProblemSubmission(params: {
  userId: string;
  problemId: string;
  language: ProgrammingLanguage;
  sourceCode: string;
}): Promise<EvaluateProblemResult> {
  const { userId, problemId, language, sourceCode } = params;

  if (!isJudge0Configured()) {
    throw new AppError(
      'Judge0 is not configured on the server. Add JUDGE0_API_URL (and credentials if required) in backend/.env to judge submissions.',
      503,
      'JUDGE0_NOT_CONFIGURED'
    );
  }

  const problem = await prisma.problem.findUnique({
    where: { id: problemId },
    include: {
      testCases: { orderBy: { orderIndex: 'asc' } },
    },
  });

  if (!problem) {
    throw new AppError('Problem not found', 404, 'NOT_FOUND');
  }
  if (!problem.isOwned) {
    throw new AppError(
      'External problems are judged on their host platform. Use self-reported tracking instead.',
      400,
      'EXTERNAL_PROBLEM_NOT_JUDGED'
    );
  }
  if (problem.testCases.length === 0) {
    throw new AppError('Problem has no test cases configured', 400, 'NO_TEST_CASES');
  }

  // Duplicate submission guard (within 5 seconds)
  const fiveSecondsAgo = new Date(Date.now() - 5000);
  const recentDup = await prisma.submission.findFirst({
    where: {
      userId,
      problemId,
      language,
      sourceCode,
      createdAt: { gte: fiveSecondsAgo },
    },
  });
  if (recentDup) {
    throw new AppError(
      'Duplicate submission detected. Please wait a few seconds before resubmitting identical code.',
      429,
      'DUPLICATE_SUBMISSION'
    );
  }

  let passedCases = 0;
  let finalVerdict: Verdict = 'ACCEPTED';
  let maxTimeMs: number | null = null;
  let maxMemoryKb: number | null = null;
  let compileOutput = '';
  let stderr = '';
  let failedCaseSummary: EvaluateProblemResult['failedCaseSummary'] | undefined;

  for (let i = 0; i < problem.testCases.length; i++) {
    const tc = problem.testCases[i];
    const run = await executeWithJudge0({
      sourceCode,
      language,
      stdin: tc.input,
      cpuTimeLimitSec: Math.max(1, problem.timeLimitMs / 1000),
      memoryLimitKb: problem.memoryLimitMb * 1024,
    });

    if (run.timeMs !== null) {
      maxTimeMs = maxTimeMs === null ? run.timeMs : Math.max(maxTimeMs, run.timeMs);
    }
    if (run.memoryKb !== null) {
      maxMemoryKb = maxMemoryKb === null ? run.memoryKb : Math.max(maxMemoryKb, run.memoryKb);
    }

    if (run.verdict === 'COMPILATION_ERROR') {
      finalVerdict = 'COMPILATION_ERROR';
      compileOutput = run.compileOutput;
      break;
    }

    if (run.verdict === 'TIME_LIMIT_EXCEEDED') {
      finalVerdict = 'TIME_LIMIT_EXCEEDED';
      failedCaseSummary = { caseNumber: i + 1, isHidden: tc.isHidden };
      break;
    }

    if (run.verdict === 'RUNTIME_ERROR' || run.verdict === 'INTERNAL_ERROR') {
      finalVerdict = run.verdict;
      stderr = run.stderr;
      failedCaseSummary = { caseNumber: i + 1, isHidden: tc.isHidden };
      break;
    }

    const actualNorm = normalizeOutput(run.stdout);
    const expectedNorm = normalizeOutput(tc.expectedOutput);

    if (actualNorm !== expectedNorm) {
      finalVerdict = 'WRONG_ANSWER';
      // Keep hidden test cases completely private!
      failedCaseSummary = tc.isHidden
        ? { caseNumber: i + 1, isHidden: true }
        : {
            caseNumber: i + 1,
            isHidden: false,
            input: tc.input,
            expectedOutput: expectedNorm,
            actualOutput: actualNorm,
          };
      break;
    }

    passedCases += 1;
  }

  const outcome = await prisma.$transaction(async (tx) => {
    const priorAccepted = await tx.submission.findFirst({
      where: { userId, problemId, verdict: 'ACCEPTED' },
    });

    const isFirstSolve = finalVerdict === 'ACCEPTED' && !priorAccepted;
    let xpAwarded = 0;

    if (isFirstSolve) {
      const xpRes = await awardXP(tx, {
        userId,
        amount: problem.xpReward,
        sourceType: 'PROBLEM_SOLVE',
        sourceId: problem.id,
        description: `Solved ${problem.title} (Judge0 Verified)`,
        preventDuplicate: true,
        incrementProblemsSolved: true,
      });
      xpAwarded = xpRes.awarded;
      await advanceQuests(tx, userId, 'SOLVE_PROBLEMS', 1);
    }

    const sub = await tx.submission.create({
      data: {
        userId,
        problemId,
        language,
        sourceCode,
        verdict: finalVerdict,
        passedCases,
        totalCases: problem.testCases.length,
        executionMs: maxTimeMs,
        memoryKb: maxMemoryKb,
        stderr: stderr || null,
        compileOutput: compileOutput || null,
        isVerified: true,
        xpAwarded,
      },
    });

    await tx.problem.update({
      where: { id: problemId },
      data: {
        submissionCount: { increment: 1 },
        acceptedCount: finalVerdict === 'ACCEPTED' ? { increment: 1 } : undefined,
      },
    });

    return { sub, xpAwarded };
  });

  if (finalVerdict === 'ACCEPTED') {
    await evaluateAchievements(userId);
  }

  return {
    submissionId: outcome.sub.id,
    verdict: finalVerdict,
    passedCases,
    totalCases: problem.testCases.length,
    executionMs: maxTimeMs,
    memoryKb: maxMemoryKb,
    compileOutput: compileOutput || null,
    stderr: stderr || null,
    xpAwarded: outcome.xpAwarded,
    failedCaseSummary,
  };
}
