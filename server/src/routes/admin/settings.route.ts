import { Router } from 'express';
import { getSystemSettings, updateSystemSettings, type SystemSettings } from '../../services/system-settings.service';

const router = Router();

router.get('/', async (_req, res, next) => {
  try {
    res.json({ settings: await getSystemSettings() });
  } catch (error) {
    next(error);
  }
});

router.put('/', async (req, res, next) => {
  try {
    const body = req.body as Partial<SystemSettings>;
    const settings = await updateSystemSettings(body);
    res.json({ settings });
  } catch (error) {
    next(error);
  }
});

export default router;
