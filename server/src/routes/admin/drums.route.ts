import { Router } from 'express';
import { getDrumTemplatesByStyle, updateDrumTemplate } from '../../db/repositories';
import { getPool } from '../../db/connection';

const router = Router();

router.get('/:styleId', async (req, res) => {
  const drums = await getDrumTemplatesByStyle(req.params.styleId);
  res.json({ drums });
});

router.put('/:styleId/:drumId', async (req, res) => {
  await updateDrumTemplate(parseInt(req.params.drumId), req.body);
  res.json({ ok: true });
});

router.post('/:styleId', async (req, res) => {
  const { instrument, midi_note, grid_division, swing, humanize_amount, steps, description } = req.body;
  const [result] = await getPool().query(
    `INSERT INTO drum_templates (style_id, instrument, midi_note, grid_division, swing, humanize_amount, steps, description)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [req.params.styleId, instrument, midi_note, grid_division || 16, swing || 0, humanize_amount || 0.05,
     JSON.stringify(steps), description || ''],
  ) as any;
  res.status(201).json({ id: result.insertId });
});

router.delete('/:styleId/:drumId', async (req, res) => {
  await getPool().query('DELETE FROM drum_templates WHERE id = ?', [parseInt(req.params.drumId)]);
  res.json({ ok: true });
});

export default router;
