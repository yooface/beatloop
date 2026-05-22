import { Router } from 'express';
import { getPool } from '../../db/connection';

const router = Router();

// GET /api/admin/users — list all users
router.get('/', async (_req, res) => {
  try {
    const [rows] = await getPool().query(
      'SELECT id, email, nickname, is_active, created_at, updated_at FROM users ORDER BY created_at DESC',
    );
    res.json({ users: rows });
  } catch (e: any) {
    res.status(500).json({ error: 'Failed to load users' });
  }
});

// GET /api/admin/users/:id — single user
router.get('/:id', async (req, res) => {
  const [rows] = await getPool().query(
    'SELECT id, email, nickname, created_at, updated_at FROM users WHERE id = ?',
    [req.params.id],
  ) as any;
  if (!rows[0]) { res.status(404).json({ error: 'Not found' }); return; }
  res.json({ user: rows[0] });
});

// PUT /api/admin/users/:id — update user (toggle active, etc.)
router.put('/:id', async (req, res) => {
  const id = parseInt(req.params.id, 10);
  const { is_active } = req.body;

  if (is_active !== undefined) {
    await getPool().query('UPDATE users SET is_active = ? WHERE id = ?', [is_active ? 1 : 0, id]);
    res.json({ ok: true });
    return;
  }

  res.status(400).json({ error: 'No valid fields to update' });
});

// DELETE /api/admin/users/:id — delete user (cascades to history + user_models)
router.delete('/:id', async (req, res) => {
  const [result] = await getPool().query('DELETE FROM users WHERE id = ?', [req.params.id]) as any;
  if (result.affectedRows === 0) { res.status(404).json({ error: 'Not found' }); return; }
  res.json({ ok: true });
});

export default router;
