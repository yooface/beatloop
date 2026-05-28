import { Router } from 'express';
import { getPool } from '../db/connection';
import { authJWT } from '../middleware/auth-jwt';

const router = Router();

router.use(authJWT);

// GET /api/history - list user's generation history
router.get('/', async (req, res) => {
  const onlyStarred = req.query.starred === 'true';
  const whereClause = onlyStarred ? 'WHERE user_id = ? AND is_starred = 1' : 'WHERE user_id = ?';

  const [rows] = await getPool().query(
    `SELECT id, style, sub_style, \`key\` as key_name, bpm, bars, model_name, model_id, generation_type, batch_id, composition_json, is_starred, created_at
     FROM generation_history ${whereClause} ORDER BY created_at DESC LIMIT 50`,
    [req.user!.userId],
  );

  res.json({ history: rows });
});

// GET /api/history/:id - get single record with full JSON
router.get('/:id', async (req, res) => {
  const [rows] = await getPool().query(
    'SELECT * FROM generation_history WHERE id = ? AND user_id = ?',
    [req.params.id, req.user!.userId],
  ) as any;

  if (!rows[0]) {
    res.status(404).json({ error: 'Not found' });
    return;
  }

  res.json({ record: rows[0] });
});

// POST /api/history - save new generation record
router.post('/', async (req, res) => {
  const { style, subStyle, key: keyName, bpm, bars, compositionJson, generationType, batchId } = req.body;

  if (!compositionJson) {
    res.status(400).json({ error: 'compositionJson required' });
    return;
  }

  const [result] = await getPool().query(
    `INSERT INTO generation_history (user_id, style, sub_style, \`key\`, bpm, bars, generation_type, batch_id, composition_json)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      req.user!.userId,
      style || '',
      subStyle || '',
      keyName || '',
      bpm || 0,
      bars || 0,
      generationType || 'beat',
      batchId || null,
      JSON.stringify(compositionJson),
    ],
  ) as any;

  res.status(201).json({ id: result.insertId });
});

// PATCH /api/history/:id/star - toggle favorite state
router.patch('/:id/star', async (req, res) => {
  const isStarred = req.body?.starred ? 1 : 0;
  const [result] = await getPool().query(
    'UPDATE generation_history SET is_starred = ? WHERE id = ? AND user_id = ?',
    [isStarred, req.params.id, req.user!.userId],
  ) as any;

  if (!result.affectedRows) {
    res.status(404).json({ error: 'Not found' });
    return;
  }

  res.json({ ok: true, isStarred: Boolean(isStarred) });
});

// DELETE /api/history/:id
router.delete('/:id', async (req, res) => {
  await getPool().query(
    'DELETE FROM generation_history WHERE id = ? AND user_id = ?',
    [req.params.id, req.user!.userId],
  );

  res.json({ ok: true });
});

export default router;
