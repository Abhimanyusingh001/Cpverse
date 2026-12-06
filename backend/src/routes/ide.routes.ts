import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../config/prisma';
import { AuthenticatedRequest, requireAuth } from '../middleware/auth';
import { executionLimiter } from '../middleware/rateLimit';
import { validateBody } from '../middleware/validate';
import { asyncHandler } from '../utils/errors';
import { executeWithJudge0, isJudge0Configured } from '../services/judge0.service';
import { evaluateProblemSubmission } from '../services/judging.service';

const router = Router();

const runSchema = z.object({
  language: z.enum(['CPP', 'JAVA', 'PYTHON']),
  sourceCode: z.string().min(1).max(60000),
  stdin: z.string().max(20000).optional().default(''),
});

const submitSchema = z.object({
  problemId: z.string().min(1),
  language: z.enum(['CPP', 'JAVA', 'PYTHON']),
  sourceCode: z.string().min(1).max(60000),
});

router.get('/status', (_req, res) => {
  res.json({
    judge0Configured: isJudge0Configured(),
    supportedLanguages: ['CPP', 'JAVA', 'PYTHON'],
    setupGuide: isJudge0Configured()
      ? 'Judge0 execution engine is configured and ready.'
      : 'Set JUDGE0_API_URL (e.g. https://judge0-ce.p.rapidapi.com or self-hosted http://localhost:2358) and optional JUDGE0_API_KEY / JUDGE0_API_HOST in backend/.env.',
  });
});

router.post(
  '/run',
  requireAuth,
  executionLimiter,
  validateBody(runSchema),
  asyncHandler(async (req, res) => {
    const { language, sourceCode, stdin } = req.body as z.infer<typeof runSchema>;
    const result = await executeWithJudge0({
      language,
      sourceCode,
      stdin,
    });
    res.json({ result });
  })
);

router.post(
  '/submit',
  requireAuth,
  executionLimiter,
  validateBody(submitSchema),
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const { problemId, language, sourceCode } = req.body as z.infer<typeof submitSchema>;
    const result = await evaluateProblemSubmission({
      userId: req.user!.userId,
      problemId,
      language,
      sourceCode,
    });
    res.json({ result });
  })
);

router.get(
  '/submissions',
  requireAuth,
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const problemId = req.query.problemId ? String(req.query.problemId) : undefined;
    const submissions = await prisma.submission.findMany({
      where: {
        userId: req.user!.userId,
        problemId: problemId || undefined,
      },
      orderBy: { createdAt: 'desc' },
      take: 30,
      include: {
        problem: { select: { slug: true, title: true, platform: true, difficulty: true } },
      },
    });
    res.json({ submissions });
  })
);

export default router;
