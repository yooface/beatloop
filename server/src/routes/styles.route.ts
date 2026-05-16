// GET /api/styles — returns all style categories and sub-styles with full presets
import { Router } from 'express';
import { STYLE_CATEGORIES } from '../data/style-presets';

const router = Router();

router.get('/', (_req, res) => {
  res.json({ categories: STYLE_CATEGORIES });
});

export default router;
