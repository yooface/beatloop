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
import midiIdeasRouter from './routes/midi-ideas.route';
import settingsRouter from './routes/settings.route';
import usageRouter from './routes/usage.route';
import adminRouter from './routes/admin';
import { seedStyleGmInstrumentPools } from './db/seed-style-gm-pools';
import { ensureMidiReferencesTable } from './services/midi-reference.service';
import { ensureDrumMidiKitTables } from './services/drum-midi-kit.service';
import { ensureSystemSettingsTable } from './services/system-settings.service';
import { ensureFreeQuotaTable } from './services/free-quota.service';
import { clientIdMiddleware } from './middleware/client-id';
import { apiRateLimit } from './middleware/rate-limits';

const app = express();

// Middleware
app.use(cors({ origin: config.corsOrigin }));
app.use(express.json({ limit: '1mb' }));
app.use(clientIdMiddleware);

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

app.use('/api', apiRateLimit);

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
    const addRoleAliases = (role: string, entry: { filePath: string; keyRootMidi: number }) => {
      const normalized = role.toLowerCase().replace(/\s+/g, '');
      if (normalized === '808' || normalized === '808sub' || normalized.includes('808sub') || normalized.includes('808bass')) {
        byRole['808'] = entry;
        byRole['808 Sub'] = entry;
        byRole['808 Sub / Low End'] = entry;
      }
    };
    for (const r of rows) {
      const entry = { filePath: r.file_path, keyRootMidi: r.key_root_midi ?? 60 };
      byRole[r.role] = entry;
      addRoleAliases(r.role || '', entry);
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
app.use('/api/midi-ideas', midiIdeasRouter);
app.use('/api/settings', settingsRouter);
app.use('/api/usage', usageRouter);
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
    is_active TINYINT(1) DEFAULT 1,
    daily_generation_limit_override INT NULL,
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
    generation_type VARCHAR(16) DEFAULT 'beat',
    batch_id VARCHAR(64) DEFAULT NULL,
    composition_json JSON NOT NULL,
    is_starred TINYINT(1) DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);

  // Migration: add model tracking columns if they don't exist
  try { await pool.query(`ALTER TABLE generation_history ADD COLUMN model_name VARCHAR(64) DEFAULT '' AFTER bars`); } catch {}
  try { await pool.query(`ALTER TABLE generation_history ADD COLUMN model_id INT DEFAULT 0 AFTER model_name`); } catch {}
  try { await pool.query(`ALTER TABLE generation_history ADD COLUMN generation_type VARCHAR(16) DEFAULT 'beat' AFTER model_id`); } catch {}
  try { await pool.query(`ALTER TABLE generation_history ADD COLUMN batch_id VARCHAR(64) DEFAULT NULL AFTER generation_type`); } catch {}
  try { await pool.query(`ALTER TABLE generation_history ADD COLUMN is_starred TINYINT(1) DEFAULT 0 AFTER composition_json`); } catch {}
  try { await pool.query(`ALTER TABLE style_presets ADD COLUMN gm_instrument_pool JSON AFTER instrument_guidance`); } catch {}
  try { await seedStyleGmInstrumentPools(); } catch (error) { console.error('[DB] Failed to seed GM instrument pools:', error); }

  // Migration: add user status column
  try { await pool.query(`ALTER TABLE users ADD COLUMN is_active TINYINT(1) DEFAULT 1 AFTER password_hash`); } catch {}
  try { await pool.query(`ALTER TABLE users ADD COLUMN daily_generation_limit_override INT NULL AFTER is_active`); } catch {}
  try { await pool.query(`ALTER TABLE ai_models ADD COLUMN api_protocol VARCHAR(32) NOT NULL DEFAULT 'chat_completions' AFTER endpoint_url`); } catch {}
  try { await pool.query(`ALTER TABLE user_models ADD COLUMN api_protocol VARCHAR(32) NOT NULL DEFAULT 'chat_completions' AFTER endpoint_url`); } catch {}
  try { await ensureMidiReferencesTable(); } catch (error) { console.error('[DB] Failed to ensure MIDI references table:', error); }
  try { await ensureDrumMidiKitTables(); } catch (error) { console.error('[DB] Failed to ensure drum MIDI kit tables:', error); }
  try { await ensureSystemSettingsTable(); } catch (error) { console.error('[DB] Failed to ensure system settings table:', error); }
  try { await ensureFreeQuotaTable(); } catch (error) { console.error('[DB] Failed to ensure free quota table:', error); }

  // Migration: add client discovery metadata for style browser/admin
  try { await pool.query(`ALTER TABLE style_presets ADD COLUMN is_featured TINYINT(1) DEFAULT 0 AFTER is_active`); } catch {}
  try { await pool.query(`ALTER TABLE style_presets ADD COLUMN featured_order INT DEFAULT 0 AFTER is_featured`); } catch {}
  try { await pool.query(`ALTER TABLE style_presets ADD COLUMN display_tags JSON NULL AFTER featured_order`); } catch {}
  try { await pool.query(`ALTER TABLE style_presets ADD COLUMN mood_tags JSON NULL AFTER display_tags`); } catch {}
  try { await pool.query(`ALTER TABLE style_presets ADD COLUMN sound_tags JSON NULL AFTER mood_tags`); } catch {}
  try { await pool.query(`ALTER TABLE style_presets ADD COLUMN search_aliases JSON NULL AFTER sound_tags`); } catch {}
  try { await pool.query(`ALTER TABLE style_presets ADD COLUMN card_description VARCHAR(255) DEFAULT '' AFTER search_aliases`); } catch {}

  await pool.query(`CREATE TABLE IF NOT EXISTS discovery_tags (
    id VARCHAR(32) PRIMARY KEY,
    type ENUM('mood','sound') NOT NULL,
    label VARCHAR(32) NOT NULL,
    subtitle VARCHAR(128) DEFAULT '',
    icon VARCHAR(64) NOT NULL,
    sort_order INT DEFAULT 0,
    is_active TINYINT(1) DEFAULT 1,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);

  await pool.query(`
    INSERT IGNORE INTO discovery_tags (id, type, label, subtitle, icon, sort_order) VALUES
      ('dreamy', 'mood', '梦幻', 'airy / cloud / ambient', 'mdi:weather-night', 10),
      ('dark', 'mood', '阴暗', 'dark / drill / horror', 'mdi:moon-waning-crescent', 20),
      ('sad', 'mood', '伤感', 'emo / guitar / melancholy', 'mdi:heart-broken-outline', 30),
      ('retro', 'mood', '复古', 'dusty / jazz / sample', 'mdi:record-player', 40),
      ('aggressive', 'mood', '攻击性', 'rage / metal / distortion', 'mdi:flash-outline', 50),
      ('club', 'mood', 'Club', 'bounce / dance / dembow', 'mdi:disc-player', 60),
      ('experimental', 'mood', '实验', 'abstract / glitch / texture', 'mdi:shape-outline', 70),
      ('808', 'sound', '808', 'sub / slide / low end', 'mdi:sine-wave', 10),
      ('guitar', 'sound', '吉他', 'nylon / emo / riff', 'mdi:guitar-acoustic', 20),
      ('rhodes', 'sound', 'Rhodes', 'keys / warm chords', 'mdi:piano', 30),
      ('sample', 'sound', '采样', 'soul / vinyl / chops', 'mdi:waveform', 40),
      ('heavy-drums', 'sound', '鼓很重', 'hard kick / bounce', 'game-icons:drum-kit', 50),
      ('melody-first', 'sound', '旋律优先', 'lead / hook / motif', 'mdi:music-note-eighth', 60),
      ('pad', 'sound', '氛围 Pad', 'texture / atmosphere', 'mdi:blur', 70),
      ('club-drums', 'sound', 'Club Drums', 'jersey / garage / house', 'mdi:metronome', 80)
  `);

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
    api_protocol VARCHAR(32) NOT NULL DEFAULT 'chat_completions',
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
    api_protocol VARCHAR(32) NOT NULL DEFAULT 'chat_completions',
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
