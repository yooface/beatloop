import { Router } from 'express';
import { authOptional } from '../middleware/auth-jwt';
import { getFreeQuotaStatus } from '../services/free-quota.service';

const router = Router();

router.get('/free-quota', authOptional, async (req, res, next) => {
  try {
    res.json({ quota: await getFreeQuotaStatus(req) });
  } catch (error) {
    next(error);
  }
});

export default router;
