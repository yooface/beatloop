import { Router } from 'express';
import { getSystemSettings } from '../services/system-settings.service';

const router = Router();

router.get('/public', async (_req, res, next) => {
  try {
    const settings = await getSystemSettings();
    res.json({
      settings: {
        guestHistoryGroupLimit: settings.guestHistoryGroupLimit,
        guestDailyGenerationLimit: settings.guestDailyGenerationLimit,
        freeUserDailyGenerationLimit: settings.freeUserDailyGenerationLimit,
        hideCompleteBeatMode: settings.hideCompleteBeatMode,
        beatIdeaGenerationCount: settings.beatIdeaGenerationCount,
      },
    });
  } catch (error) {
    next(error);
  }
});

export default router;
