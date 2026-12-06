import { Router } from 'express';
import { ContestStatus, ContestType, ProgrammingLanguage, Verdict } from '@prisma/client';
import { z } from 'zod';
import { prisma } from '../config/prisma';
import { AuthenticatedRequest, optionalAuth, requireAuth } from '../middleware/auth';
import { executionLimiter } from '../middleware/rateLimit';
import { validateBody } from '../middleware/validate';
import { AppError, asyncHandler } from '../utils/errors';
import { executeWithJudge0, isJudge0Configured, normalizeOutput } from '../services/judge0.service';
import { advanceQuests, awardXP, evaluateAchievements } from '../services/xp.service';
import { emitContestStandings } from '../socket';

const router = Router();

const createContestSchema = z.object({
  title: z.string().min(4).max(120),
  description: z.string().min(10).max(2000),
  startTime: z.string().datetime(),
  durationMinutes: z.coerce.number().int().min(15).max(360),
  scoringRule: z.enum(['ICPC_POINTS', 'ATCODER_POINTS']).default('ICPC_POINTS'),
  type: z.enum(['OFFICIAL', 'COMMUNITY']).default('COMMUNITY'),
  problems: z
    .array(
      z.object({
        problemId: z.string().min(1),
        label: z.string().min(1).max(3),
        points: z.coerce.number().int().min(50).max(2000).default(100),
      })
    )
    .min(1)
    .max(10),
});

const contestSubmitSchema = z.object({
  contestProblemId: z.string().min(1),
  mode: z.enum(['JUDGE0', 'SELF_REPORT']).default('JUDGE0'),
  language: z.enum(['CPP', 'JAVA', 'PYTHON']).default('CPP'),
  sourceCode: z.string().max(60000).optional().default(''),
});

async function buildStandings(contestId: string) {
  const rows = await prisma.contestParticipant.findMany({
    where: { contestId },
    orderBy: [
      { verifiedScore: 'desc' },
      { penaltyMinutes: 'asc' },
      { selfReportedCount: 'desc' },
      { joinedAt: 'asc' },
    ],
    include: {
      user: {
        select: {
          username: true,
          profile: { select: { displayName: true, rank: true } },
        },
      },
    },
  });

  return rows.map((r, idx) => ({
    position: idx + 1,
    userId: r.userId,
    username: r.user.username,
    displayName: r.user.profile?.displayName ?? r.user.username,
    rank: r.user.profile?.rank ?? 'BRONZE',
    verifiedScore: r.verifiedScore,
    penaltyMinutes: r.penaltyMinutes,
    selfReportedCount: r.selfReportedCount,
    solvedCount: r.solvedProblemIds.length,
    virtualStartedAt: r.virtualStartedAt,
    finishedAt: r.finishedAt,
  }));
}

function deriveEffectiveStatus(contest: { startTime: Date; durationMinutes: number; status: ContestStatus }): ContestStatus {
  if (contest.status === 'ENDED') return 'ENDED';
  const now = Date.now();
  const start = contest.startTime.getTime();
  const end = start + contest.durationMinutes * 60 * 1000;
  if (now < start) return 'UPCOMING';
  if (now <= end) return 'LIVE';
  return 'ENDED';
}

router.get(
  '/',
  optionalAuth,
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const statusFilter = req.query.status ? String(req.query.status) : undefined;
    const contests = await prisma.contest.findMany({
      where: { isPublished: true },
      orderBy: [{ status: 'asc' }, { startTime: 'desc' }],
      include: {
        creator: { select: { username: true } },
        _count: { select: { problems: true, participants: true } },
        participants: req.user
          ? { where: { userId: req.user.userId }, select: { id: true, verifiedScore: true, virtualStartedAt: true } }
          : false,
      },
    });

    const mapped = contests
      .map((c) => ({
        ...c,
        effectiveStatus: deriveEffectiveStatus(c),
        joined: Array.isArray(c.participants) && c.participants.length > 0,
      }))
      .filter((c) => !statusFilter || statusFilter === 'ALL' || c.effectiveStatus === statusFilter);

    res.json({ contests: mapped });
  })
);

router.post(
  '/',
  requireAuth,
  validateBody(createContestSchema),
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const body = req.body as z.infer<typeof createContestSchema>;
    const contestType: ContestType =
      body.type === 'OFFICIAL' && req.user!.role === 'ADMIN' ? 'OFFICIAL' : 'COMMUNITY';

    const startDate = new Date(body.startTime);
    const status: ContestStatus = startDate.getTime() > Date.now() ? 'UPCOMING' : 'LIVE';
    const slug = `${body.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 45)}-${Date.now().toString(36).slice(-4)}`;

    const contest = await prisma.contest.create({
      data: {
        slug,
        title: body.title,
        description: body.description,
        type: contestType,
        status,
        startTime: startDate,
        durationMinutes: body.durationMinutes,
        scoringRule: body.scoringRule,
        xpRewardPool: 250,
        creatorId: req.user!.userId,
        problems: {
          create: body.problems.map((p, idx) => ({
            problemId: p.problemId,
            label: p.label.toUpperCase(),
            points: p.points,
            orderIndex: idx,
          })),
        },
      },
      include: { problems: true },
    });

    res.status(201).json({ contest });
  })
);

router.get(
  '/:id',
  optionalAuth,
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const id = String(req.params.id);
    const contest = await prisma.contest.findUnique({
      where: { id },
      include: {
        creator: { select: { username: true } },
        problems: {
          orderBy: { orderIndex: 'asc' },
          include: {
            problem: {
              select: {
                id: true,
                slug: true,
                title: true,
                platform: true,
                isOwned: true,
                externalUrl: true,
                sourceAttribution: true,
                difficulty: true,
                statement: true,
                inputFormat: true,
                outputFormat: true,
                constraints: true,
                timeLimitMs: true,
                memoryLimitMb: true,
                starterCpp: true,
                starterJava: true,
                starterPython: true,
                testCases: {
                  where: { isHidden: false },
                  orderBy: { orderIndex: 'asc' },
                  select: { id: true, input: true, expectedOutput: true, explanation: true },
                },
              },
            },
          },
        },
      },
    });

    if (!contest) throw new AppError('Contest not found', 404, 'NOT_FOUND');

    const [participant, submissions, standings] = await Promise.all([
      req.user
        ? prisma.contestParticipant.findUnique({
            where: { contestId_userId: { contestId: id, userId: req.user.userId } },
          })
        : Promise.resolve(null),
      req.user
        ? prisma.contestSubmission.findMany({
            where: { contestId: id, userId: req.user.userId },
            orderBy: { createdAt: 'desc' },
            include: { contestProblem: { select: { label: true } } },
          })
        : Promise.resolve([]),
      buildStandings(id),
    ]);

    res.json({
      contest: {
        ...contest,
        effectiveStatus: deriveEffectiveStatus(contest),
      },
      participant,
      submissions,
      standings,
    });
  })
);

router.post(
  '/:id/join',
  requireAuth,
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const id = String(req.params.id);
    const userId = req.user!.userId;
    const contest = await prisma.contest.findUnique({ where: { id } });
    if (!contest) throw new AppError('Contest not found', 404, 'NOT_FOUND');

    const existing = await prisma.contestParticipant.findUnique({
      where: { contestId_userId: { contestId: id, userId } },
    });

    if (existing) {
      res.json({ participant: existing, alreadyJoined: true });
      return;
    }

    const participant = await prisma.$transaction(async (tx) => {
      const created = await tx.contestParticipant.create({
        data: {
          contestId: id,
          userId,
        },
      });
      await tx.userProfile.update({
        where: { userId },
        data: { contestsParticipated: { increment: 1 } },
      });
      await advanceQuests(tx, userId, 'JOIN_CONTEST', 1);
      return created;
    });

    const standings = await buildStandings(id);
    emitContestStandings(id, standings);
    await evaluateAchievements(userId);

    res.status(201).json({ participant, standings });
  })
);

router.post(
  '/:id/start-virtual',
  requireAuth,
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const id = String(req.params.id);
    const userId = req.user!.userId;
    const contest = await prisma.contest.findUnique({ where: { id } });
    if (!contest) throw new AppError('Contest not found', 404, 'NOT_FOUND');

    let participant = await prisma.contestParticipant.findUnique({
      where: { contestId_userId: { contestId: id, userId } },
    });

    if (!participant) {
      participant = await prisma.$transaction(async (tx) => {
        const created = await tx.contestParticipant.create({
          data: {
            contestId: id,
            userId,
            virtualStartedAt: new Date(),
          },
        });
        await tx.userProfile.update({
          where: { userId },
          data: { contestsParticipated: { increment: 1 } },
        });
        await advanceQuests(tx, userId, 'JOIN_CONTEST', 1);
        return created;
      });
    } else if (!participant.virtualStartedAt) {
      participant = await prisma.contestParticipant.update({
        where: { id: participant.id },
        data: { virtualStartedAt: new Date() },
      });
    }

    const standings = await buildStandings(id);
    emitContestStandings(id, standings);
    res.json({ participant });
  })
);

router.post(
  '/:id/submit',
  requireAuth,
  executionLimiter,
  validateBody(contestSubmitSchema),
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const contestId = String(req.params.id);
    const userId = req.user!.userId;
    const body = req.body as z.infer<typeof contestSubmitSchema>;

    const [contest, contestProblem, participant] = await Promise.all([
      prisma.contest.findUnique({ where: { id: contestId } }),
      prisma.contestProblem.findUnique({
        where: { id: body.contestProblemId },
        include: {
          problem: { include: { testCases: { orderBy: { orderIndex: 'asc' } } } },
        },
      }),
      prisma.contestParticipant.findUnique({
        where: { contestId_userId: { contestId, userId } },
      }),
    ]);

    if (!contest || !contestProblem || contestProblem.contestId !== contestId) {
      throw new AppError('Contest problem not found', 404, 'NOT_FOUND');
    }
    if (!participant) {
      throw new AppError('Join or start the virtual contest before submitting', 400, 'NOT_JOINED');
    }
    if (participant.finishedAt) {
      throw new AppError('You have already finished this contest session', 400, 'CONTEST_FINISHED');
    }

    const startAnchor = participant.virtualStartedAt ?? contest.startTime;
    const elapsedMinutes = Math.max(1, Math.round((Date.now() - startAnchor.getTime()) / 60000));

    // External problem self-reporting (explicitly NOT verified by Judge0)
    if (!contestProblem.problem.isOwned || body.mode === 'SELF_REPORT') {
      if (contestProblem.problem.isOwned) {
        throw new AppError('CPVERSE-owned problems require Judge0 verification', 400, 'JUDGE0_REQUIRED');
      }

      const alreadyTracked = await prisma.contestSubmission.findFirst({
        where: {
          contestId,
          contestProblemId: contestProblem.id,
          userId,
          verdict: 'SELF_REPORTED',
        },
      });

      const sub = await prisma.$transaction(async (tx) => {
        const created = await tx.contestSubmission.create({
          data: {
            contestId,
            contestProblemId: contestProblem.id,
            userId,
            language: body.language as ProgrammingLanguage,
            sourceCode:
              body.sourceCode ||
              `// Self-reported external solve on ${contestProblem.problem.platform}`,
            verdict: 'SELF_REPORTED',
            isVerified: false,
            pointsAwarded: 0, // External self-reports do NOT inflate verifiedScore
            elapsedMinutes,
          },
        });

        if (!alreadyTracked) {
          await tx.contestParticipant.update({
            where: { id: participant.id },
            data: { selfReportedCount: { increment: 1 } },
          });
        }
        return created;
      });

      const standings = await buildStandings(contestId);
      emitContestStandings(contestId, standings);
      res.json({ submission: sub, standings });
      return;
    }

    // CPVERSE-owned problem -> Full Judge0 verification
    if (!isJudge0Configured()) {
      throw new AppError(
        'Judge0 is not configured on the server. Set JUDGE0_API_URL in backend/.env to evaluate contest submissions.',
        503,
        'JUDGE0_NOT_CONFIGURED'
      );
    }

    const testCases = contestProblem.problem.testCases;
    let passedCases = 0;
    let finalVerdict: Verdict = 'ACCEPTED';
    let maxTimeMs: number | null = null;
    let compileOutput = '';
    let stderr = '';

    for (const tc of testCases) {
      const run = await executeWithJudge0({
        sourceCode: body.sourceCode,
        language: body.language as ProgrammingLanguage,
        stdin: tc.input,
        cpuTimeLimitSec: Math.max(1, contestProblem.problem.timeLimitMs / 1000),
        memoryLimitKb: contestProblem.problem.memoryLimitMb * 1024,
      });

      if (run.timeMs !== null) {
        maxTimeMs = maxTimeMs === null ? run.timeMs : Math.max(maxTimeMs, run.timeMs);
      }
      if (run.verdict === 'COMPILATION_ERROR') {
        finalVerdict = 'COMPILATION_ERROR';
        compileOutput = run.compileOutput;
        break;
      }
      if (run.verdict === 'TIME_LIMIT_EXCEEDED' || run.verdict === 'RUNTIME_ERROR') {
        finalVerdict = run.verdict;
        stderr = run.stderr;
        break;
      }
      if (normalizeOutput(run.stdout) !== normalizeOutput(tc.expectedOutput)) {
        finalVerdict = 'WRONG_ANSWER';
        break;
      }
      passedCases += 1;
    }

    const alreadySolved = participant.solvedProblemIds.includes(contestProblem.problemId);
    const pointsAwarded = finalVerdict === 'ACCEPTED' && !alreadySolved ? contestProblem.points : 0;

    const submission = await prisma.$transaction(async (tx) => {
      const created = await tx.contestSubmission.create({
        data: {
          contestId,
          contestProblemId: contestProblem.id,
          userId,
          language: body.language as ProgrammingLanguage,
          sourceCode: body.sourceCode,
          verdict: finalVerdict,
          isVerified: true,
          pointsAwarded,
          elapsedMinutes,
          passedCases,
          totalCases: testCases.length,
          executionMs: maxTimeMs,
          stderr: stderr || null,
          compileOutput: compileOutput || null,
        },
      });

      if (finalVerdict === 'ACCEPTED' && !alreadySolved) {
        await tx.contestParticipant.update({
          where: { id: participant.id },
          data: {
            verifiedScore: { increment: contestProblem.points },
            penaltyMinutes: { increment: elapsedMinutes },
            solvedProblemIds: { push: contestProblem.problemId },
          },
        });
        await tx.userProfile.update({
          where: { userId },
          data: { contestPoints: { increment: contestProblem.points } },
        });
      } else if (finalVerdict !== 'ACCEPTED' && !alreadySolved && finalVerdict !== 'COMPILATION_ERROR') {
        // ICPC style 10-min penalty on wrong attempts before AC
        await tx.contestParticipant.update({
          where: { id: participant.id },
          data: { penaltyMinutes: { increment: 10 } },
        });
      }

      return created;
    });

    const standings = await buildStandings(contestId);
    emitContestStandings(contestId, standings);
    res.json({ submission, standings });
  })
);

router.post(
  '/:id/finish',
  requireAuth,
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const contestId = String(req.params.id);
    const userId = req.user!.userId;

    const [contest, participant] = await Promise.all([
      prisma.contest.findUnique({ where: { id: contestId } }),
      prisma.contestParticipant.findUnique({
        where: { contestId_userId: { contestId, userId } },
      }),
    ]);

    if (!contest || !participant) {
      throw new AppError('Participation record not found', 404, 'NOT_FOUND');
    }

    if (participant.xpRewardClaimed) {
      res.json({ participant, xpAwarded: 0 });
      return;
    }

    const baseXp = 60 + Math.min(250, Math.round(participant.verifiedScore * 0.4));

    const updated = await prisma.$transaction(async (tx) => {
      const p = await tx.contestParticipant.update({
        where: { id: participant.id },
        data: {
          finishedAt: participant.finishedAt ?? new Date(),
          xpRewardClaimed: true,
        },
      });

      await awardXP(tx, {
        userId,
        amount: baseXp,
        sourceType: 'CONTEST',
        sourceId: contestId,
        description: `Completed contest: ${contest.title}`,
        preventDuplicate: true,
      });

      await tx.notification.create({
        data: {
          userId,
          type: 'CONTEST_RESULT',
          title: 'Contest Session Complete',
          message: `Finished ${contest.title} with ${participant.verifiedScore} verified points (+${baseXp} XP).`,
          link: `/contests/${contestId}`,
        },
      });

      return p;
    });

    await evaluateAchievements(userId);
    res.json({ participant: updated, xpAwarded: baseXp });
  })
);

router.get(
  '/:id/standings',
  asyncHandler(async (req, res) => {
    const contestId = String(req.params.id);
    const standings = await buildStandings(contestId);
    res.json({ standings });
  })
);

export default router;
