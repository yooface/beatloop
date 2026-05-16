// Server configuration (env-based with defaults)

export const config = {
  port: parseInt(process.env.PORT || '3001', 10),
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:3000',
  nodeEnv: process.env.NODE_ENV || 'development',
  generateTimeoutMs: 120_000, // 2 minutes max for AI generation
};
