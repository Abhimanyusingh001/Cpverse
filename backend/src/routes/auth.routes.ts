import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { OAuth2Client } from 'google-auth-library';
import { z } from 'zod';
import { env } from '../config/env';
import { prisma } from '../config/prisma';
import { authLimiter } from '../middleware/rateLimit';
import { AuthenticatedRequest, requireAuth, signToken } from '../middleware/auth';
import { validateBody } from '../middleware/validate';
import { AppError, asyncHandler } from '../utils/errors';
import { calculateLevelInfo } from '../utils/ranks';

const router = Router();
const googleClient = env.GOOGLE_CLIENT_ID ? new OAuth2Client(env.GOOGLE_CLIENT_ID) : null;

const registerSchema = z.object({
  email: z.string().email().toLowerCase().trim(),
  username: z
    .string()
    .min(3)
    .max(24)
    .regex(/^[a-zA-Z0-9_]+$/, 'Username can only contain letters, numbers, and underscores'),
  password: z.string().min(8, 'Password must be at least 8 characters').max(128),
  displayName: z.string().min(2).max(50).optional(),
  bio: z.string().max(300).optional(),
});

const loginSchema = z.object({
  identifier: z.string().min(1).trim(), // email or username
  password: z.string().min(1),
});

const googleSchema = z.object({
  idToken: z.string().min(10),
});

function serializeAuthUser(user: {
  id: string;
  email: string;
  username: string;
  role: 'USER' | 'MODERATOR' | 'ADMIN';
  createdAt: Date;
  profile: {
    displayName: string;
    avatarUrl: string | null;
    bio: string;
    xp: number;
    level: number;
    rank: string;
    problemsSolved: number;
    currentStreak: number;
    maxStreak: number;
    editorialCount: number;
    contestsParticipated: number;
  } | null;
}) {
  const xp = user.profile?.xp ?? 0;
  return {
    id: user.id,
    email: user.email,
    username: user.username,
    role: user.role,
    createdAt: user.createdAt,
    profile: user.profile
      ? {
          ...user.profile,
          levelInfo: calculateLevelInfo(xp),
        }
      : null,
  };
}

router.get('/config', (_req, res) => {
  res.json({
    googleOAuthEnabled: Boolean(env.GOOGLE_CLIENT_ID),
    googleClientId: env.GOOGLE_CLIENT_ID || null,
    judge0Configured: Boolean(env.JUDGE0_API_URL),
  });
});

router.post(
  '/register',
  authLimiter,
  validateBody(registerSchema),
  asyncHandler(async (req, res) => {
    const { email, username, password, displayName, bio } = req.body as z.infer<typeof registerSchema>;

    const existing = await prisma.user.findFirst({
      where: {
        OR: [{ email }, { username: { equals: username, mode: 'insensitive' } }],
      },
    });

    if (existing) {
      throw new AppError(
        existing.email === email ? 'Email is already registered' : 'Username is already taken',
        409,
        'CONFLICT'
      );
    }

    const passwordHash = await bcrypt.hash(password, 12);

    const created = await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          email,
          username,
          passwordHash,
          lastLoginAt: new Date(),
          profile: {
            create: {
              displayName: displayName || username,
              bio: bio || 'Exploring the CPVERSE competitive programming universe.',
              xp: 50,
              level: 1,
              rank: 'BRONZE',
            },
          },
        },
        include: { profile: true },
      });

      await tx.xPTransaction.create({
        data: {
          userId: user.id,
          amount: 50,
          sourceType: 'WELCOME_BONUS',
          sourceId: user.id,
          description: 'Entered the CPVERSE Universe (+50 XP)',
        },
      });

      await tx.notification.create({
        data: {
          userId: user.id,
          type: 'SYSTEM',
          title: 'Welcome to CPVERSE!',
          message: 'Your command center is live. Start with Arrays in the DSA Universe or try an Algorithm Arena challenge.',
          link: '/dsa-universe',
        },
      });

      return user;
    });

    const token = signToken({
      userId: created.id,
      username: created.username,
      role: created.role,
    });

    res.status(201).json({
      token,
      user: serializeAuthUser(created),
    });
  })
);

router.post(
  '/login',
  authLimiter,
  validateBody(loginSchema),
  asyncHandler(async (req, res) => {
    const { identifier, password } = req.body as z.infer<typeof loginSchema>;
    const normalized = identifier.toLowerCase();

    const user = await prisma.user.findFirst({
      where: {
        OR: [
          { email: normalized },
          { username: { equals: identifier, mode: 'insensitive' } },
        ],
      },
      include: { profile: true },
    });

    if (!user || !user.passwordHash) {
      throw new AppError('Invalid credentials', 401, 'INVALID_CREDENTIALS');
    }

    if (user.isBanned) {
      throw new AppError('Your account has been suspended', 403, 'ACCOUNT_BANNED');
    }

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      throw new AppError('Invalid credentials', 401, 'INVALID_CREDENTIALS');
    }

    await prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });

    const token = signToken({
      userId: user.id,
      username: user.username,
      role: user.role,
    });

    res.json({
      token,
      user: serializeAuthUser(user),
    });
  })
);

router.post(
  '/google',
  authLimiter,
  validateBody(googleSchema),
  asyncHandler(async (req, res) => {
    if (!googleClient || !env.GOOGLE_CLIENT_ID) {
      throw new AppError(
        'Google OAuth is not configured on the server. Set GOOGLE_CLIENT_ID to enable it.',
        503,
        'GOOGLE_OAUTH_NOT_CONFIGURED'
      );
    }

    const { idToken } = req.body as z.infer<typeof googleSchema>;
    const ticket = await googleClient.verifyIdToken({
      idToken,
      audience: env.GOOGLE_CLIENT_ID,
    });
    const payload = ticket.getPayload();
    if (!payload || !payload.email || !payload.sub) {
      throw new AppError('Invalid Google token', 401, 'INVALID_GOOGLE_TOKEN');
    }

    const email = payload.email.toLowerCase();
    let user = await prisma.user.findFirst({
      where: { OR: [{ googleId: payload.sub }, { email }] },
      include: { profile: true },
    });

    if (!user) {
      const baseHandle = (payload.name || email.split('@')[0])
        .replace(/[^a-zA-Z0-9_]/g, '_')
        .slice(0, 18) || 'coder';
      const uniqueSuffix = Math.floor(1000 + Math.random() * 9000);
      const username = `${baseHandle}_${uniqueSuffix}`;

      user = await prisma.user.create({
        data: {
          email,
          username,
          googleId: payload.sub,
          lastLoginAt: new Date(),
          profile: {
            create: {
              displayName: payload.name || username,
              avatarUrl: payload.picture || null,
              bio: 'Joined via Google OAuth.',
              xp: 50,
            },
          },
        },
        include: { profile: true },
      });
    }

    if (user.isBanned) {
      throw new AppError('Account suspended', 403, 'ACCOUNT_BANNED');
    }

    const token = signToken({
      userId: user.id,
      username: user.username,
      role: user.role,
    });

    res.json({
      token,
      user: serializeAuthUser(user),
    });
  })
);

router.get(
  '/me',
  requireAuth,
  asyncHandler(async (req: AuthenticatedRequest, res) => {
    const user = await prisma.user.findUnique({
      where: { id: req.user!.userId },
      include: { profile: true },
    });

    if (!user) {
      throw new AppError('User not found', 404, 'NOT_FOUND');
    }

    res.json({ user: serializeAuthUser(user) });
  })
);

router.post('/logout', (_req, res) => {
  res.json({ ok: true, message: 'Logged out successfully' });
});

export default router;
