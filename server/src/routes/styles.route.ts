// GET /api/styles — returns all style categories and sub-styles from DB
import { Router } from 'express';
import type { StyleCategoryGroup } from '../types/composition';
import { getAllStyles, styleRowToPreset } from '../db/repositories';
import { getPool } from '../db/connection';

const router = Router();

router.get('/', async (_req, res) => {
  try {
    const rows = await getAllStyles();
    const groups = new Map<string, StyleCategoryGroup>();

    for (const row of rows) {
      if (!groups.has(row.parent_style)) {
        groups.set(row.parent_style, {
          id: row.parent_style as any,
          name: row.parent_style === 'boom-bap' ? 'Boom Bap' : 'Trap',
          description: '',
          subStyles: [],
        });
      }
      groups.get(row.parent_style)!.subStyles.push(styleRowToPreset(row));
    }

    res.json({ categories: Array.from(groups.values()) });
  } catch {
    // DB not available — load static fallback
    const { STYLE_CATEGORIES } = await import('../data/style-presets');
    res.json({ categories: STYLE_CATEGORIES });
  }
});

// GET /api/styles/:id/instruments — get style instrument assignments for preview
router.get('/:id/instruments', async (req, res) => {
  try {
    const [rows] = await getPool().query(
      `SELECT si.role, os.name, os.file_path, os.key_root_midi, os.instrument_type
       FROM style_instruments si
       JOIN one_shots os ON os.id = si.one_shot_id
       WHERE si.style_id = ?`,
      [req.params.id],
    );
    const byRole: Record<string, { filePath: string; keyRootMidi: number }> = {};
    for (const r of rows as any[]) {
      byRole[r.role] = { filePath: r.file_path, keyRootMidi: r.key_root_midi };
    }
    res.json({ instruments: byRole, defaults: {} });
  } catch {
    res.json({ instruments: {}, defaults: {} });
  }
});

export default router;
