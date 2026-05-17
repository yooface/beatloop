import { Router } from 'express';
import { getAllStyles, getStyleById, updateStyle } from '../../db/repositories';

const router = Router();

router.get('/', async (_req, res) => {
  const styles = await getAllStyles();
  res.json({ styles });
});

router.get('/:id', async (req, res) => {
  const style = await getStyleById(req.params.id);
  if (!style) { res.status(404).json({ error: 'Style not found' }); return; }
  res.json({ style });
});

router.put('/:id', async (req, res) => {
  await updateStyle(req.params.id, req.body);
  const updated = await getStyleById(req.params.id);
  res.json({ style: updated });
});

export default router;
