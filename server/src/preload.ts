import dotenv from 'dotenv';
import path from 'path';

const env = process.env.NODE_ENV || 'development';
dotenv.config({ path: path.resolve(__dirname, `../.env.${env}`) });
dotenv.config({ path: path.resolve(__dirname, '../.env.local'), override: true });

// Also fix SMTP host if user uses yeah.net but forgot to change host
if (process.env.SMTP_USER?.includes('@yeah.net') && process.env.SMTP_HOST === 'smtp.qq.com') {
  process.env.SMTP_HOST = 'smtp.yeah.net';
}
