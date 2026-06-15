import { Router } from 'express';
import { getPool } from '../../db/connection';

const router = Router();

function maskApiKey(value?: string) {
  if (!value) return '';
  if (value.length <= 10) return '****';
  return `${value.slice(0, 6)}****${value.slice(-4)}`;
}

// GET /api/admin/models — list all system models without exposing raw api_key
router.get('/', async (_req, res) => {
  try {
    const [rows] = await getPool().query(
      'SELECT * FROM ai_models ORDER BY sort_order, id',
    ) as any;
    res.json({
      models: rows.map((row: any) => ({
        ...row,
        api_key: '',
        api_key_masked: maskApiKey(row.api_key),
      })),
    });
  } catch (e: any) {
    res.status(500).json({ error: 'Failed to load models' });
  }
});

// POST /api/admin/models — create system model
router.post('/', async (req, res) => {
  const { name, provider, model_id, api_key, endpoint_url, is_active, sort_order } = req.body;
  if (!name || !provider || !model_id || !api_key) {
    res.status(400).json({ error: '名称、提供商、模型ID、API Key 为必填' }); return;
  }

  try {
    const [result] = await getPool().query(
      `INSERT INTO ai_models (name, provider, model_id, api_key, endpoint_url, is_active, sort_order)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [name, provider, model_id, api_key, endpoint_url || null, is_active ?? 1, sort_order ?? 0],
    ) as any;
    res.status(201).json({
      model: {
        id: result.insertId,
        ...req.body,
        api_key: '',
        api_key_masked: maskApiKey(api_key),
      },
    });
  } catch (e: any) {
    res.status(500).json({ error: '模型添加失败' });
  }
});

// PUT /api/admin/models/:id — update system model
router.put('/:id', async (req, res) => {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) { res.status(400).json({ error: '无效的模型 ID' }); return; }

  const allowed = ['name', 'provider', 'model_id', 'api_key', 'endpoint_url', 'is_active', 'is_default', 'sort_order'];
  const sets: string[] = [];
  const values: any[] = [];
  for (const f of allowed) {
    if (req.body[f] !== undefined) {
      if (f === 'api_key' && String(req.body[f]).trim() === '') continue;
      sets.push(`${f} = ?`);
      values.push(req.body[f]);
    }
  }
  if (sets.length === 0) { res.status(400).json({ error: '没有要更新的字段' }); return; }

  values.push(id);
  await getPool().query(`UPDATE ai_models SET ${sets.join(', ')} WHERE id = ?`, values);
  res.json({ ok: true });
});

// DELETE /api/admin/models/:id
router.delete('/:id', async (req, res) => {
  const id = parseInt(req.params.id, 10);
  await getPool().query('DELETE FROM ai_models WHERE id = ?', [id]);
  res.json({ ok: true });
});

// PUT /api/admin/models/:id/set-default
router.put('/:id/set-default', async (req, res) => {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) { res.status(400).json({ error: '无效的模型 ID' }); return; }

  await getPool().query('UPDATE ai_models SET is_default = 0');
  await getPool().query('UPDATE ai_models SET is_default = 1 WHERE id = ?', [id]);
  res.json({ ok: true });
});

export default router;
