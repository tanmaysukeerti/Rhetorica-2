import { Router } from 'express';
import { requireAuth } from '../middleware/requireAuth.ts';
import { FirestoreRequestError, getLeaderboard } from '../userProfile.ts';

export const leaderboardRouter = Router();

leaderboardRouter.use(requireAuth);

leaderboardRouter.get('/', async (req, res) => {
  try {
    const entries = await getLeaderboard(req.idToken!);
    res.json(entries);
  } catch (error) {
    if (error instanceof FirestoreRequestError) {
      const status = error.status === 401 || error.status === 403 ? error.status : 502;
      res.status(status).json({ error: error.message });
      return;
    }
    console.error(error);
    res.status(500).json({ error: 'Unexpected server error.' });
  }
});
