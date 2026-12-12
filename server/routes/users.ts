import { Router } from 'express';
import { requireAuth } from '../middleware/requireAuth.ts';
import { FirestoreRequestError, getUserProfile, saveUserProfile } from '../userProfile.ts';
import { ProfileValidationError } from '../profileValidation.ts';

export const usersRouter = Router();

usersRouter.use(requireAuth);

usersRouter.get('/:uid', async (req, res) => {
  if (req.params.uid !== req.firebaseIdentity!.uid) {
    res.status(403).json({ error: 'You can only access your own profile.' });
    return;
  }

  try {
    const profile = await getUserProfile(req.idToken!, req.params.uid, req.firebaseIdentity!.email);
    if (!profile) {
      res.status(404).json({ error: 'Profile not found.' });
      return;
    }
    res.json(profile);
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

usersRouter.put('/:uid', async (req, res) => {
  if (req.params.uid !== req.firebaseIdentity!.uid) {
    res.status(403).json({ error: 'You can only update your own profile.' });
    return;
  }

  try {
    await saveUserProfile(req.idToken!, req.params.uid, req.body, req.firebaseIdentity!.email);
    res.status(204).end();
  } catch (error) {
    if (error instanceof ProfileValidationError) {
      res.status(400).json({ error: error.message });
      return;
    }
    if (error instanceof FirestoreRequestError) {
      const status = error.status === 401 || error.status === 403 ? error.status : 502;
      res.status(status).json({ error: error.message });
      return;
    }
    console.error(error);
    res.status(500).json({ error: 'Unexpected server error.' });
  }
});
