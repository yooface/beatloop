import { Router } from 'express';
import { getPool } from '../../db/connection';
import { getUserQuotaStatus } from '../../services/free-quota.service';

const router = Router();

// GET /api/admin/users — list all users
router.get('/', async (_req, res) => {
  try {
    const [rows] = await getPool().query(
      `SELECT id, email, nickname, is_active, daily_generation_limit_override, created_at, updated_at
       FROM users
       ORDER BY created_at DESC`,
    ) as any;
    const users = await Promise.all(rows.map(async (user: any) => {
      const quota = await getUserQuotaStatus(user.id);
      return {
        ...user,
        daily_generation_limit_override: quota.customLimit,
        effective_daily_generation_limit: quota.limit,
        today_generation_used: quota.used,
        today_generation_remaining: quota.remaining,
        inherits_system_limit: quota.inheritsSystemLimit,
      };
    }));
    res.json({ users });
  } catch (e: any) {
    res.status(500).json({ error: 'Failed to load users' });
  }
});

// GET /api/admin/users/:id — single user
router.get('/:id', async (req, res) => {
  const [rows] = await getPool().query(
    `SELECT id, email, nickname, is_active, daily_generation_limit_override, created_at, updated_at
     FROM users WHERE id = ?`,
    [req.params.id],
  ) as any;
  if (!rows[0]) { res.status(404).json({ error: 'Not found' }); return; }
  const quota = await getUserQuotaStatus(rows[0].id);
  res.json({
    user: {
      ...rows[0],
      daily_generation_limit_override: quota.customLimit,
      effective_daily_generation_limit: quota.limit,
      today_generation_used: quota.used,
      today_generation_remaining: quota.remaining,
      inherits_system_limit: quota.inheritsSystemLimit,
    },
  });
});

// PUT /api/admin/users/:id — update user (toggle active, etc.)
router.put('/:id', async (req, res) => {
  const id = parseInt(req.params.id, 10);
  const { is_active, daily_generation_limit_override } = req.body;
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ error: 'Invalid user id' });
    return;
  }

  const fields: string[] = [];
  const values: Array<number | null> = [];

  if (is_active !== undefined) {
    fields.push('is_active = ?');
    values.push(is_active ? 1 : 0);
  }

  if (daily_generation_limit_override !== undefined) {
    if (daily_generation_limit_override === null || daily_generation_limit_override === '') {
      fields.push('daily_generation_limit_override = NULL');
    } else {
      const limit = Number(daily_generation_limit_override);
      if (!Number.isInteger(limit) || limit < 0 || limit > 100000) {
        res.status(400).json({ error: '额度必须是 0 到 100000 之间的整数' });
        return;
      }
      fields.push('daily_generation_limit_override = ?');
      values.push(limit);
    }
  }

  if (fields.length === 0) {
    res.status(400).json({ error: 'No valid fields to update' });
    return;
  }

  const [result] = await getPool().query(
    `UPDATE users SET ${fields.join(', ')} WHERE id = ?`,
    [...values, id],
  ) as any;
  if (result.affectedRows === 0) {
    res.status(404).json({ error: 'Not found' });
    return;
  }
  res.json({ ok: true });
});

// DELETE /api/admin/users/:id — delete user (cascades to history + user_models)
router.delete('/:id', async (req, res) => {
  const [result] = await getPool().query('DELETE FROM users WHERE id = ?', [req.params.id]) as any;
  if (result.affectedRows === 0) { res.status(404).json({ error: 'Not found' }); return; }
  res.json({ ok: true });
});

export default router;
