import { Router } from 'express';
import { getAllPromptTemplates, updatePromptTemplate } from '../../db/repositories';

const router = Router();

router.get('/', async (_req, res) => {
  const prompts = await getAllPromptTemplates();
  res.json({ prompts });
});

router.put('/:id', async (req, res) => {
  const { content } = req.body;
  if (!content) { res.status(400).json({ error: 'content is required' }); return; }
  await updatePromptTemplate(req.params.id, content);
  res.json({ ok: true });
});

export default router;
