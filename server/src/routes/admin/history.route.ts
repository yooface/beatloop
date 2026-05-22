import { Router } from 'express';
import { getPool } from '../../db/connection';
import { GM_MELODIC, GM_DRUM_MAP } from '../../data/gm-instruments';

const router = Router();

// GET /api/admin/history — list all generation records
router.get('/', async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page as string) || 1);
    const pageSize = Math.min(100, Math.max(1, parseInt(req.query.pageSize as string) || 20));
    const offset = (page - 1) * pageSize;

    const [rows] = await getPool().query(
      `SELECT gh.id, gh.user_id, u.email, u.nickname,
              gh.style, gh.sub_style, gh.\`key\` as key_name, gh.bpm, gh.bars,
              gh.model_name, gh.model_id,
              gh.composition_json, gh.created_at
       FROM generation_history gh
       LEFT JOIN users u ON gh.user_id = u.id
       ORDER BY gh.created_at DESC
       LIMIT ? OFFSET ?`,
      [pageSize, offset],
    ) as any;

    const [countResult] = await getPool().query(
      'SELECT COUNT(*) as total FROM generation_history',
    ) as any;

    const records = rows.map((r: any) => ({
      ...r,
      composition_json: undefined, // Don't send full JSON in list
      trackCount: r.composition_json?.tracks?.length || 0,
      chordCount: r.composition_json?.chordProgression?.length || 0,
    }));

    res.json({ records, total: countResult[0].total, page, pageSize });
  } catch (e: any) {
    console.error('[Admin History] Error:', e.message);
    res.status(500).json({ error: 'Failed to load history' });
  }
});

// GET /api/admin/history/:id — full detail
router.get('/:id', async (req, res) => {
  try {
    const [rows] = await getPool().query(
      `SELECT gh.*, u.email, u.nickname
       FROM generation_history gh
       LEFT JOIN users u ON gh.user_id = u.id
       WHERE gh.id = ?`,
      [req.params.id],
    ) as any;

    if (!rows[0]) { res.status(404).json({ error: 'Not found' }); return; }

    const record = rows[0];
    const plan = typeof record.composition_json === 'string'
      ? JSON.parse(record.composition_json) : record.composition_json;

    // Enrich tracks with human-readable program/instrument names
    if (plan?.tracks) {
      for (const track of plan.tracks) {
        if (track.midiChannel === 9) {
          track.programName = GM_DRUM_MAP[track.program] || `鼓音符 ${track.program}`;
        } else if (track.program != null && GM_MELODIC[track.program]) {
          track.programName = GM_MELODIC[track.program];
        } else if (track.program != null) {
          track.programName = `GM ${track.program}`;
        }
      }
    }

    res.json({
      record: {
        id: record.id,
        userId: record.user_id,
        email: record.email,
        nickname: record.nickname,
        style: record.style,
        subStyle: record.sub_style,
        key: record.key,
        bpm: record.bpm,
        bars: record.bars,
        modelName: record.model_name,
        modelId: record.model_id,
        compositionPlan: plan,
        createdAt: record.created_at,
      },
    });
  } catch (e: any) {
    res.status(500).json({ error: 'Failed to load record' });
  }
});

export default router;
