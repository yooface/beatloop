import { Router } from 'express';
import { getPool } from '../../db/connection';

const router = Router();

// GET /api/admin/styles/:id/instruments — get instrument assignments for a style
router.get('/:id/instruments', async (req, res) => {
  const [rows] = await getPool().query(
    `SELECT si.role, si.one_shot_id, os.name, os.instrument_type, os.file_path, os.key_root_midi
     FROM style_instruments si
     JOIN one_shots os ON os.id = si.one_shot_id
     WHERE si.style_id = ?
     ORDER BY si.role`,
    [req.params.id],
  );
  res.json({ instruments: rows });
});

// PUT /api/admin/styles/:id/instruments — update instrument assignments
// Body: { instruments: { role: one_shot_id, ... } }
router.put('/:id/instruments', async (req, res) => {
  const { instruments } = req.body;
  if (!instruments || typeof instruments !== 'object') {
    res.status(400).json({ error: 'instruments object required' });
    return;
  }

  const conn = await getPool().getConnection();
  try {
    // Delete existing assignments for this style
    await conn.query('DELETE FROM style_instruments WHERE style_id = ?', [req.params.id]);

    // Insert new assignments
    for (const [role, oneShotId] of Object.entries(instruments)) {
      if (!oneShotId) continue;
      await conn.query(
        'INSERT INTO style_instruments (style_id, role, one_shot_id) VALUES (?, ?, ?)',
        [req.params.id, role, oneShotId],
      );
    }

    res.json({ ok: true });
  } finally {
    conn.release();
  }
});

export default router;
