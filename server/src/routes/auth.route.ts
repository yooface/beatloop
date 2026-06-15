import { Router } from 'express';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { getPool } from '../db/connection';
import { config } from '../config';
import { sendVerificationCode, generateCode, storeCode, verifyCode } from '../services/email.service';
import { authRateLimit, verificationCodeRateLimit } from '../middleware/rate-limits';

const router = Router();

// POST /api/auth/send-code — send verification code to email
router.post('/send-code', verificationCodeRateLimit, async (req, res) => {
  const { email } = req.body;
  if (!email || !email.includes('@')) { res.status(400).json({ error: '请输入有效邮箱' }); return; }

  try {
    const code = generateCode();
    storeCode(email, code);
    await sendVerificationCode(email, code);
    res.json({ ok: true, message: '验证码已发送' });
  } catch (e: any) {
    console.error('[Auth] Send code error:', e.message);
    res.status(500).json({ error: '验证码发送失败，请检查邮件服务配置' });
  }
});

// POST /api/auth/login — login with email + password, or email + code
router.post('/login', authRateLimit, async (req, res) => {
  const { email, password, code } = req.body;
  if (!email) { res.status(400).json({ error: '请输入邮箱' }); return; }

  const [rows] = await getPool().query(
    'SELECT id, email, nickname, password_hash, is_active FROM users WHERE email = ?',
    [email],
  ) as any;

  const user = rows[0];
  if (user && user.is_active === 0) {
    res.status(403).json({ error: '账号已停用，请联系管理员' });
    return;
  }

  // If using verification code
  if (code) {
    if (!await verifyCode(email, code)) { res.status(400).json({ error: '验证码错误或已过期' }); return; }

    if (!user) {
      // User doesn't exist — signal to client to register
      res.json({ needRegister: true, email });
      return;
    }

    const token = jwt.sign({ userId: user.id, email: user.email }, config.jwtSecret, { expiresIn: '30d' });
    res.json({ ok: true, token, user: { id: user.id, email: user.email, nickname: user.nickname } });
    return;
  }

  // Password login
  if (!password) { res.status(400).json({ error: '请输入密码或验证码' }); return; }
  if (!user) { res.status(400).json({ error: '邮箱或密码错误' }); return; }

  const valid = await bcrypt.compare(password, user.password_hash);
  if (!valid) { res.status(400).json({ error: '邮箱或密码错误' }); return; }

  const token = jwt.sign({ userId: user.id, email: user.email }, config.jwtSecret, { expiresIn: '30d' });
  res.json({ ok: true, token, user: { id: user.id, email: user.email, nickname: user.nickname } });
});

// POST /api/auth/register — register with email + code + nickname + password
router.post('/register', authRateLimit, async (req, res) => {
  const { email, code, nickname, password } = req.body;
  if (!email || !code || !nickname || !password) {
    res.status(400).json({ error: '请填写完整信息' }); return;
  }
  if (!/^(?=.*[a-zA-Z])(?=.*\d)[^\s]{10,}$/.test(password)) {
    res.status(400).json({ error: '密码至少10位，需包含字母和数字' }); return;
  }
  if (!await verifyCode(email, code)) { res.status(400).json({ error: '验证码错误或已过期' }); return; }

  // Check if already registered
  const [existing] = await getPool().query('SELECT id FROM users WHERE email = ?', [email]) as any;
  if (existing.length > 0) { res.status(400).json({ error: '该邮箱已注册，请直接登录' }); return; }

  const passwordHash = await bcrypt.hash(password, 10);
  const [result] = await getPool().query(
    'INSERT INTO users (email, nickname, password_hash) VALUES (?, ?, ?)',
    [email, nickname, passwordHash],
  ) as any;

  const userId = result.insertId;
  const token = jwt.sign({ userId, email }, config.jwtSecret, { expiresIn: '30d' });
  res.status(201).json({ ok: true, token, user: { id: userId, email, nickname } });
});

// POST /api/auth/reset-password — reset password with email + code + newPassword
router.post('/reset-password', authRateLimit, async (req, res) => {
  const { email, code, newPassword } = req.body;
  if (!email || !code || !newPassword) {
    res.status(400).json({ error: '请填写完整信息' }); return;
  }
  if (!/^(?=.*[a-zA-Z])(?=.*\d)[^\s]{10,}$/.test(newPassword)) {
    res.status(400).json({ error: '密码至少10位，需包含字母和数字' }); return;
  }

  if (!await verifyCode(email, code)) {
    res.status(400).json({ error: '验证码错误或已过期' }); return;
  }

  const [rows] = await getPool().query(
    'SELECT id FROM users WHERE email = ?',
    [email],
  ) as any;

  if (!rows[0]) {
    res.status(404).json({ error: '该邮箱未注册' }); return;
  }

  const passwordHash = await bcrypt.hash(newPassword, 10);
  await getPool().query('UPDATE users SET password_hash = ? WHERE id = ?', [passwordHash, rows[0].id]);

  res.json({ ok: true, message: '密码重置成功' });
});

export default router;
