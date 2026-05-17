import { Router } from 'express';
import { getPool } from '../../db/connection';

const router = Router();

router.get('/', async (_req, res) => {
  const [kits] = await getPool().query('SELECT * FROM sample_kits WHERE is_active = 1');
  res.json({ kits });
});

export default router;
