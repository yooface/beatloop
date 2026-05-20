import { Router } from 'express';
import { getAllPromptTemplates, updatePromptTemplate, getPromptVersions, activatePromptVersion } from '../../db/repositories';
import { getPool } from '../../db/connection';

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

// DELETE /api/admin/prompts/:id/versions/:versionId — delete a version
router.delete('/:id/versions/:versionId', async (req, res) => {
  const versionId = parseInt(req.params.versionId);
  if (isNaN(versionId)) { res.status(400).json({ error: 'Invalid version id' }); return; }
  await getPool().query('DELETE FROM prompt_versions WHERE id = ? AND prompt_id = ?', [versionId, req.params.id]);
  res.json({ ok: true });
});

// GET /api/admin/prompts/:id/versions — list all saved versions
router.get('/:id/versions', async (req, res) => {
  const versions = await getPromptVersions(req.params.id);
  res.json({ versions });
});

// PUT /api/admin/prompts/:id/activate/:version — activate a specific version
router.put('/:id/activate/:version', async (req, res) => {
  const version = parseInt(req.params.version);
  if (isNaN(version)) { res.status(400).json({ error: 'version must be a number' }); return; }
  try {
    await activatePromptVersion(req.params.id, version);
    res.json({ ok: true });
  } catch (e: any) {
    res.status(404).json({ error: e.message || 'Activation failed' });
  }
});

export default router;
