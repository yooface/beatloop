import nodemailer from 'nodemailer';
import { getPool } from '../db/connection';
import { config } from '../config';

let transporter: nodemailer.Transporter | null = null;

function getTransporter() {
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: config.email.host,
      port: config.email.port,
      secure: config.email.secure,
      auth: { user: config.email.user, pass: config.email.pass },
    });
  }
  return transporter;
}

export function generateCode(): string {
  return String(Math.floor(100000 + Math.random() * 900000));
}

export async function storeCode(email: string, code: string): Promise<void> {
  // Clean up old codes for this email first
  await getPool().query('DELETE FROM verification_codes WHERE email = ?', [email]);
  const expiresAt = new Date(Date.now() + 5 * 60 * 1000);
  await getPool().query(
    'INSERT INTO verification_codes (email, code, expires_at) VALUES (?, ?, ?)',
    [email, code, expiresAt],
  );
}

export async function verifyCode(email: string, code: string): Promise<boolean> {
  const [rows] = await getPool().query(
    'SELECT code FROM verification_codes WHERE email = ? AND expires_at > NOW() ORDER BY expires_at DESC LIMIT 1',
    [email],
  ) as any;

  if (!rows[0] || rows[0].code !== code) return false;

  // Delete the verified code
  await getPool().query('DELETE FROM verification_codes WHERE email = ?', [email]);
  return true;
}

export async function sendVerificationCode(email: string, code: string): Promise<void> {
  await getTransporter().sendMail({
    from: config.email.from || config.email.user,
    to: email,
    subject: 'Beat Loop — 邮箱验证码',
    html: `<div style="font-family:sans-serif;max-width:400px;margin:0 auto;padding:24px;background:#121212;color:#fff;border-radius:8px">
      <h2 style="color:#1DB954">Beat Loop</h2>
      <p>你的验证码是：</p>
      <div style="font-size:32px;font-weight:700;letter-spacing:8px;text-align:center;padding:16px;background:#1E1E1E;border-radius:6px;margin:16px 0">${code}</div>
      <p style="color:#999;font-size:13px">5 分钟内有效，请勿转发给他人。</p>
    </div>`,
  });
}
