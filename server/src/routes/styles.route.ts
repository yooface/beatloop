// GET /api/styles — returns all style categories and sub-styles from DB
import { Router } from 'express';
import type { StyleCategoryGroup } from '../types/composition';
import { getAllStyles, styleRowToPreset } from '../db/repositories';
import { getPool } from '../db/connection';

const router = Router();

const CATEGORY_LABELS: Record<string, string> = {
  'boom-bap': 'Boom Bap',
  trap: 'Trap',
  melodic: 'Melodic',
  underground: 'Underground',
  alternative: 'Alternative',
  'type-beat': 'Type Beat',
  global: 'Global',
  electronic: 'Electronic',
};

function formatCategoryName(id: string): string {
  return CATEGORY_LABELS[id] || id
    .split(/[-_]/)
    .map(w => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}

router.get('/', async (_req, res) => {
  try {
    const rows = await getAllStyles();
    const groups = new Map<string, StyleCategoryGroup>();

    for (const row of rows) {
      if (!groups.has(row.parent_style)) {
        groups.set(row.parent_style, {
          id: row.parent_style,
          name: formatCategoryName(row.parent_style),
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
router.get('/discovery-tags', async (_req, res) => {
  try {
    const [rows] = await getPool().query(
      `SELECT id, type, label, subtitle, icon, sort_order
       FROM discovery_tags
       WHERE is_active = 1
       ORDER BY type, sort_order, label`,
    ) as any;
    res.json({
      tags: rows.map((row: any) => ({
        id: row.id,
        type: row.type,
        label: row.label,
        subtitle: row.subtitle || '',
        icon: row.icon,
        sortOrder: row.sort_order || 0,
      })),
    });
  } catch {
    res.json({ tags: [] });
  }
});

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
    const addRoleAliases = (role: string, entry: { filePath: string; keyRootMidi: number }) => {
      const normalized = role.toLowerCase().replace(/\s+/g, '');
      if (normalized === '808' || normalized === '808sub' || normalized.includes('808sub') || normalized.includes('808bass')) {
        byRole['808'] = entry;
        byRole['808 Sub'] = entry;
        byRole['808 Sub / Low End'] = entry;
      }
    };
    for (const r of rows as any[]) {
      const entry = { filePath: r.file_path, keyRootMidi: r.key_root_midi };
      byRole[r.role] = entry;
      addRoleAliases(r.role || '', entry);
    }
    res.json({ instruments: byRole, defaults: {} });
  } catch {
    res.json({ instruments: {}, defaults: {} });
  }
});

export default router;
