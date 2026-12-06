import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { corsOriginCheck, env } from './config/env';
import { generalLimiter } from './middleware/rateLimit';
import { errorMiddleware } from './utils/errors';
import authRoutes from './routes/auth.routes';
import publicRoutes from './routes/public.routes';
import usersRoutes from './routes/users.routes';
import dashboardRoutes from './routes/dashboard.routes';
import topicsRoutes from './routes/topics.routes';
import problemsRoutes from './routes/problems.routes';
import solutionsRoutes from './routes/solutions.routes';
import communityRoutes from './routes/community.routes';
import ideRoutes from './routes/ide.routes';
import contestsRoutes from './routes/contests.routes';
import arenaRoutes from './routes/arena.routes';
import questsRoutes from './routes/quests.routes';
import leaderboardsRoutes from './routes/leaderboards.routes';
import notificationsRoutes from './routes/notifications.routes';
import adminRoutes from './routes/admin.routes';

export function createApp() {
  const app = express();

  app.set('trust proxy', 1);
  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    })
  );
  app.use(
    cors({
      origin: corsOriginCheck,
      credentials: true,
    })
  );
  app.use(express.json({ limit: '1mb' }));
  app.use(morgan(env.NODE_ENV === 'production' ? 'combined' : 'dev'));
  app.use('/api', generalLimiter);

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      service: 'cpverse-api',
      timestamp: new Date().toISOString(),
    });
  });

  app.use('/api/public', publicRoutes);
  app.use('/api/auth', authRoutes);
  app.use('/api/users', usersRoutes);
  app.use('/api/dashboard', dashboardRoutes);
  app.use('/api/topics', topicsRoutes);
  app.use('/api/problems', problemsRoutes);
  app.use('/api/solutions', solutionsRoutes);
  app.use('/api/community', communityRoutes);
  app.use('/api/ide', ideRoutes);
  app.use('/api/contests', contestsRoutes);
  app.use('/api/arena', arenaRoutes);
  app.use('/api/quests', questsRoutes);
  app.use('/api/leaderboards', leaderboardsRoutes);
  app.use('/api/notifications', notificationsRoutes);
  app.use('/api/admin', adminRoutes);

  app.use((_req, res) => {
    res.status(404).json({ error: 'Endpoint not found', code: 'NOT_FOUND' });
  });

  app.use(errorMiddleware);

  return app;
}
