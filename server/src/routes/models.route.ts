import { Router } from 'express';
import { getPool } from '../db/connection';
import { CODEX_CLI_MODEL_ID, detectCodexCli } from '../services/local-agent.service';

const router = Router();

// GET /api/models — expose local API connections without their keys.
router.get('/', async (_req, res) => {
  try {
    const [[rows], codex] = await Promise.all([
      getPool().query('SELECT id, name, provider, model_id, endpoint_url, is_default, is_active FROM ai_models WHERE is_active = 1 ORDER BY sort_order, id') as any,
      detectCodexCli(),
    ]);
    const models = rows.filter((row: any) => row.endpoint_url !== 'local://codex-cli').map((row: any) => ({
      ...row,
      endpoint_url: undefined,
      is_default: row.is_default === 1,
      is_active: row.is_active === 1,
      source: 'local',
    }));
    if (codex.available) {
      models.unshift({
        id: CODEX_CLI_MODEL_ID,
        name: 'Codex CLI',
        provider: 'codex-cli',
        model_id: '本机默认模型',
        is_default: false,
        is_active: true,
        source: 'local-agent',
        local_agent: 'codex',
        version: codex.version,
      });
    }
    res.json({ models });
  } catch (e: any) {
    res.status(500).json({ error: 'Failed to load models' });
  }
});

export default router;
