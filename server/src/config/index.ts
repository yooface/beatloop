// Server configuration (env-based with defaults)

export const config = {
  port: parseInt(process.env.PORT || '3001', 10),
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:3000',
  nodeEnv: process.env.NODE_ENV || 'development',
  generateTimeoutMs: 120_000, // 2 minutes max for AI generation

  db: {
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '3306', 10),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '1234',
    database: process.env.DB_NAME || 'beat_inspiration',
  },

  adminKey: process.env.ADMIN_KEY || 'beat-admin-2024',
};
