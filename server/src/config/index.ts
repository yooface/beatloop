// Server configuration — env vars loaded by dotenv in index.ts

function env(key: string, fallback: string): string {
  return process.env[key] || fallback;
}

export const config = {
  port: parseInt(process.env.PORT || '3001', 10),
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:3000',
  nodeEnv: process.env.NODE_ENV || 'development',
  generateTimeoutMs: 120_000, // 2 minutes max for AI generation
  debugSavePrompts: process.env.NODE_ENV !== 'production' && process.env.DEBUG_SAVE_PROMPTS === 'true',

  useMelodyDslReferences: process.env.USE_MELODY_DSL_REFERENCES === 'true',

  db: {
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '3306', 10),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '1234',
    database: process.env.DB_NAME || 'beat_inspiration',
  },

  adminKey: process.env.ADMIN_KEY || '111111',

  jwtSecret: process.env.JWT_SECRET || 'beat-inspiration-jwt-secret-change-me',

  email: {
    host: process.env.SMTP_HOST || 'smtp.qq.com',
    port: parseInt(process.env.SMTP_PORT || '465', 10),
    secure: process.env.SMTP_SECURE !== 'false',
    user: process.env.SMTP_USER || '',
    pass: process.env.SMTP_PASS || '',
    from: process.env.SMTP_FROM || '',
  },
};
