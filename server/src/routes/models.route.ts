import { Router } from 'express';
import { getPool } from '../db/connection';
import { authJWT, authOptional } from '../middleware/auth-jwt';
import { getSystemModels, getUserModels } from '../services/model.service';

const router = Router();

// GET /api/models — system models + current user's custom models (no api_key exposed)
router.get('/', authOptional, async (req, res) => {
  try {
    const systemModels = await getSystemModels();
    let userModels: any[] = [];
    if (req.user) {
      userModels = await getUserModels(req.user.userId);
    }
    res.json({ models: [...systemModels, ...userModels] });
  } catch (e: any) {
    res.status(500).json({ error: 'Failed to load models' });
  }
});

// POST /api/models — create custom model (requires auth)
router.post('/', authJWT, async (req, res) => {
  const { name, provider, model_id, api_key, endpoint_url } = req.body;
  if (!name || !provider || !model_id || !api_key) {
    res.status(400).json({ error: '请填写完整信息（名称、提供商、模型ID、API Key 为必填）' }); return;
  }
  if (!['claude', 'openai', 'compatible'].includes(provider)) {
    res.status(400).json({ error: 'provider 必须为 claude、openai 或 compatible' }); return;
  }

  try {
    const [result] = await getPool().query(
      `INSERT INTO user_models (user_id, name, provider, model_id, api_key, endpoint_url)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [req.user!.userId, name, provider, model_id, api_key, endpoint_url || null],
    ) as any;
    res.status(201).json({ id: result.insertId });
  } catch (e: any) {
    res.status(500).json({ error: '模型添加失败' });
  }
});

// PUT /api/models/:id — update own custom model
router.put('/:id', authJWT, async (req, res) => {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) { res.status(400).json({ error: '无效的模型 ID' }); return; }

  // Verify ownership
  const [rows] = await getPool().query(
    'SELECT id FROM user_models WHERE id = ? AND user_id = ?',
    [id, req.user!.userId],
  ) as any;
  if (!rows[0]) { res.status(404).json({ error: '模型不存在或无权操作' }); return; }

  const fields: string[] = [];
  const values: any[] = [];
  for (const f of ['name', 'provider', 'model_id', 'api_key', 'endpoint_url']) {
    if (req.body[f] !== undefined) {
      fields.push(`${f} = ?`);
      values.push(req.body[f]);
    }
  }
  if (fields.length === 0) { res.status(400).json({ error: '没有要更新的字段' }); return; }

  values.push(id);
  await getPool().query(`UPDATE user_models SET ${fields.join(', ')} WHERE id = ?`, values);
  res.json({ ok: true });
});

// DELETE /api/models/:id — delete own custom model
router.delete('/:id', authJWT, async (req, res) => {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) { res.status(400).json({ error: '无效的模型 ID' }); return; }

  const [result] = await getPool().query(
    'DELETE FROM user_models WHERE id = ? AND user_id = ?',
    [id, req.user!.userId],
  ) as any;
  if (result.affectedRows === 0) { res.status(404).json({ error: '模型不存在或无权操作' }); return; }
  res.json({ ok: true });
});

export default router;
