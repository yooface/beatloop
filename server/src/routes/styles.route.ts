// GET /api/styles — returns all style categories and sub-styles from DB
import { Router } from 'express';
import type { StyleCategoryGroup } from '../types/composition';
import { getAllStyles, styleRowToPreset } from '../db/repositories';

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

export default router;
