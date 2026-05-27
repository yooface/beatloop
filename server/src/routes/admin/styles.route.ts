import { Router } from 'express';
import { getAllStyles, getStyleById } from '../../db/repositories';
import { getPool } from '../../db/connection';

const router = Router();

router.get('/', async (_req, res) => {
  const styles = await getAllStyles(true);
  res.json({ styles });
});

router.get('/:id', async (req, res) => {
  const style = await getStyleById(req.params.id, true);
  if (!style) { res.status(404).json({ error: 'Style not found' }); return; }
  res.json({ style });
});

router.put('/:id', async (req, res) => {
  // Exclude auto-managed columns — MySQL handles these automatically
  const fields = Object.keys(req.body).filter((k: string) =>
    k !== 'id' && k !== 'created_at' && k !== 'updated_at',
  );
  if (fields.length > 0) {
    const setClause = fields.map(f => `\`${f}\` = ?`).join(', ');
    const values = fields.map(f => {
      const v = (req.body as any)[f];
      return (typeof v === 'object' && v !== null) ? JSON.stringify(v) : v;
    });
    await getPool().query(`UPDATE style_presets SET ${setClause} WHERE id = ?`, [...values, req.params.id]);
  }
  const updated = await getStyleById(req.params.id);
  res.json({ style: updated });
});

router.post('/', async (req, res) => {
  const { id, name, parent_style } = req.body;
  if (!id || !name || !parent_style) {
    res.status(400).json({ error: 'id, name, parent_style required' });
    return;
  }
  await getPool().query(
    `INSERT INTO style_presets (id, name, parent_style, description, bpm_default, bpm_min, bpm_max,
     recommended_keys, harmonic_character, melodic_character, bass_character, drum_character,
     common_progressions, production_notes, instrument_guidance)
     VALUES (?, ?, ?, ?, 140, 70, 180, '[]', '', '', '', '', '[]', '', '')`,
    [id, name, parent_style, req.body.description || ''],
  );
  const style = await getStyleById(id);
  res.status(201).json({ style });
});

router.delete('/:id', async (req, res) => {
  await getPool().query('DELETE FROM style_presets WHERE id = ?', [req.params.id]);
  res.json({ ok: true });
});

export default router;
