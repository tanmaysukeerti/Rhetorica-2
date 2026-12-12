import './env.ts';
import express from 'express';
import { usersRouter } from './routes/users.ts';
import { leaderboardRouter } from './routes/leaderboard.ts';
import { bossRouter } from './routes/boss.ts';
import { learningRouter } from './routes/learning.ts';
import { labsRouter } from './routes/labs.ts';

// The Express app with just the API routes. Kept free of any listen()/static
// serving so it can be reused both by the local dev server (server/index.ts)
// and by the Vercel serverless function (api/[...path].mjs).
const app = express();
app.disable('x-powered-by');
app.get('/api/health', (_req, res) => {
  res.set('Cache-Control', 'no-store').json({ status: 'ok' });
});
app.use(express.json());

app.use('/api/users', usersRouter);
app.use('/api/leaderboard', leaderboardRouter);
app.use('/api/boss', bossRouter);
app.use('/api/learning', learningRouter);
app.use('/api/labs', labsRouter);

// Keep missing API URLs out of the single-page app's HTML fallback.
app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'API route not found.' });
});

export default app;
