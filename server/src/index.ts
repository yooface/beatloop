// Beat Loop — Express Server Entry Point
// Env loaded via preload.ts (--import flag in dev/start scripts)
import path from 'path';
import express from 'express';
import cors from 'cors';
import { config } from './config';
import { errorHandler } from './middleware/error-handler';
import { initDb } from './db';
import { getPool } from './db/connection';
import stylesRouter from './routes/styles.route';
import generateRouter from './routes/generate.route';
import authRouter from './routes/auth.route';
import historyRouter from './routes/history.route';
import modelsRouter from './routes/models.route';
import adminRouter from './routes/admin';

const app = express();

// Middleware
app.use(cors({ origin: config.corsOrigin }));
app.use(express.json({ limit: '1mb' }));

// Static sample files
app.use('/samples', express.static(path.resolve(__dirname, '../public/samples')));

// Request logging
app.use((req, _res, next) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.path}`);
  next();
});

// Routes
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', version: '0.1.0' });
});

// Public API: get instrument types
app.get('/api/instrument-types', async (_req, res) => {
  try {
    const [rows] = await getPool().query('SELECT id, name, category, midi_note FROM instrument_types WHERE is_active = 1 ORDER BY category, id');
    res.json({ types: rows });
  } catch { res.json({ types: [] }); }
});

// Public API: get default one-shots for each role
app.get('/api/one-shots/defaults', async (_req, res) => {
  try {
    const [rows] = await getPool().query(
      `SELECT o1.role, o1.instrument_type, o1.file_path, o1.key_root_midi
       FROM one_shots o1
       JOIN (SELECT role, MIN(id) as min_id FROM one_shots WHERE is_default = 1 GROUP BY role) o2
         ON o1.role = o2.role AND o1.id = o2.min_id`,
    ) as any;
    const byRole: Record<string, { filePath: string; keyRootMidi: number }> = {};
    const byName: Record<string, { filePath: string; keyRootMidi: number }> = {};
    for (const r of rows) {
      const entry = { filePath: r.file_path, keyRootMidi: r.key_root_midi ?? 60 };
      byRole[r.role] = entry;
      if (r.instrument_type) byName[r.instrument_type] = entry;
    }
    res.json({ byRole, byName });
  } catch { res.json({ byRole: {}, byName: {} }); }
});

app.use('/api/styles', stylesRouter);
app.use('/api/generate', generateRouter);
app.use('/api/auth', authRouter);
app.use('/api/history', historyRouter);
app.use('/api/models', modelsRouter);
app.use('/api/admin', adminRouter);

// Global error handler (must be last)
app.use(errorHandler);

// Start
async function start() {
  await initDb();
  const pool = getPool();

  // Ensure users + generation_history tables exist
  await pool.query(`CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    email VARCHAR(255) NOT NULL UNIQUE,
    nickname VARCHAR(64) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);

  await pool.query(`CREATE TABLE IF NOT EXISTS generation_history (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    style VARCHAR(32) NOT NULL,
    sub_style VARCHAR(32) NOT NULL,
    \`key\` VARCHAR(16) NOT NULL,
    bpm INT NOT NULL,
    bars INT NOT NULL,
    model_name VARCHAR(64) DEFAULT '',
    model_id INT DEFAULT 0,
    composition_json JSON NOT NULL,
    is_starred TINYINT(1) DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);

  // Migration: add model tracking columns if they don't exist
  try { await pool.query(`ALTER TABLE generation_history ADD COLUMN model_name VARCHAR(64) DEFAULT '' AFTER bars`); } catch {}
  try { await pool.query(`ALTER TABLE generation_history ADD COLUMN model_id INT DEFAULT 0 AFTER model_name`); } catch {}
  try { await pool.query(`ALTER TABLE generation_history ADD COLUMN is_starred TINYINT(1) DEFAULT 0 AFTER composition_json`); } catch {}

  // Migration: add user status column
  try { await pool.query(`ALTER TABLE users ADD COLUMN is_active TINYINT(1) DEFAULT 1 AFTER password_hash`); } catch {}

  // Migration: add client discovery metadata for style browser/admin
  try { await pool.query(`ALTER TABLE style_presets ADD COLUMN is_featured TINYINT(1) DEFAULT 0 AFTER is_active`); } catch {}
  try { await pool.query(`ALTER TABLE style_presets ADD COLUMN featured_order INT DEFAULT 0 AFTER is_featured`); } catch {}
  try { await pool.query(`ALTER TABLE style_presets ADD COLUMN display_tags JSON NULL AFTER featured_order`); } catch {}
  try { await pool.query(`ALTER TABLE style_presets ADD COLUMN mood_tags JSON NULL AFTER display_tags`); } catch {}
  try { await pool.query(`ALTER TABLE style_presets ADD COLUMN sound_tags JSON NULL AFTER mood_tags`); } catch {}
  try { await pool.query(`ALTER TABLE style_presets ADD COLUMN search_aliases JSON NULL AFTER sound_tags`); } catch {}
  try { await pool.query(`ALTER TABLE style_presets ADD COLUMN card_description VARCHAR(255) DEFAULT '' AFTER search_aliases`); } catch {}

  await pool.query(`CREATE TABLE IF NOT EXISTS verification_codes (
    id INT AUTO_INCREMENT PRIMARY KEY,
    email VARCHAR(255) NOT NULL,
    code VARCHAR(6) NOT NULL,
    expires_at DATETIME NOT NULL,
    INDEX idx_email (email),
    INDEX idx_expires (expires_at)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);

  await pool.query(`CREATE TABLE IF NOT EXISTS ai_models (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(64) NOT NULL,
    provider ENUM('claude','openai','compatible') NOT NULL DEFAULT 'compatible',
    model_id VARCHAR(128) NOT NULL,
    api_key VARCHAR(512) NOT NULL,
    endpoint_url VARCHAR(512),
    is_default TINYINT(1) DEFAULT 0,
    is_active TINYINT(1) DEFAULT 1,
    sort_order INT DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);

  await pool.query(`CREATE TABLE IF NOT EXISTS user_models (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    name VARCHAR(64) NOT NULL,
    provider ENUM('claude','openai','compatible') NOT NULL DEFAULT 'compatible',
    model_id VARCHAR(128) NOT NULL,
    api_key VARCHAR(512) NOT NULL,
    endpoint_url VARCHAR(512),
    is_active TINYINT(1) DEFAULT 1,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);

  app.listen(config.port, () => {
    console.log(`Beat Loop server running on http://localhost:${config.port}`);
    console.log(`Environment: ${config.nodeEnv}`);
  });
}

start().catch(err => {
  console.error('Failed to start server:', err);
  process.exit(1);
});

export default app;
