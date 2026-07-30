import { Router } from 'express';
import { getPool } from '../db/connection';

const router = Router();

// GET /api/models — expose local API connections without their keys.
router.get('/', async (_req, res) => {
  try {
    const [rows] = await getPool().query(
      'SELECT id, name, provider, model_id, is_default, is_active FROM ai_models WHERE is_active = 1 ORDER BY sort_order, id',
    ) as any;
    res.json({ models: rows.map((row: any) => ({
      ...row,
      is_default: row.is_default === 1,
      is_active: row.is_active === 1,
      source: 'local',
    })) });
  } catch (e: any) {
    res.status(500).json({ error: 'Failed to load models' });
  }
});

export default router;
