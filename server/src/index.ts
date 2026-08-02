// Beat Loop — Express Server Entry Point
// Env loaded via preload.ts (--import flag in dev/start scripts)
import path from 'path';
import fs from 'fs';
import express from 'express';
import cors from 'cors';
import { config } from './config';
import { errorHandler } from './middleware/error-handler';
import { initDb } from './db';
import { getPool } from './db/connection';
import stylesRouter from './routes/styles.route';
import generateRouter from './routes/generate.route';
import midiIdeasRouter from './routes/midi-ideas.route';
import generationProgressRouter from './routes/generation-progress.route';
import modelsRouter from './routes/models.route';
import adminRouter from './routes/admin';
import { seedStyleGmInstrumentPools } from './db/seed-style-gm-pools';
import { seedDefaultData } from './db/seed-default-data';
import { ensureMidiReferencesTable } from './services/midi-reference.service';
import { ensureDrumMidiKitTables } from './services/drum-midi-kit.service';

const app = express();

// Middleware
app.use(cors({ origin: config.corsOrigin }));
app.use(express.json({ limit: '1mb' }));

// 静态素材：用户上传内容放在 userData，仓库内置素材只读提供。
fs.mkdirSync(config.uploadDir, { recursive: true });
app.use('/samples', express.static(config.uploadDir));
app.use('/samples', express.static(path.resolve(__dirname, '../public/samples')));

// Request logging
app.use((req, _res, next) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.path}`);
  next();
});

// Routes
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', version: '0.1.3' });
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
app.use('/api/midi-ideas', midiIdeasRouter);
app.use('/api/generation-progress', generationProgressRouter);
app.use('/api/models', modelsRouter);
app.use('/api/admin', adminRouter);

// 桌面版由本机服务同时托管已构建的前端，避免 file:// 页面无法访问本地 API。
if (process.env.SERVE_CLIENT === 'true') {
  const clientDist = path.resolve(__dirname, '../../client/dist');
  app.use(express.static(clientDist));
  app.get('*', (_req, res) => res.sendFile(path.join(clientDist, 'index.html')));
}

// Global error handler (must be last)
app.use(errorHandler);

// Start
async function start() {
  await initDb();
  await seedDefaultData();
  try { await seedStyleGmInstrumentPools(); } catch (error) { console.error('[DB] Failed to seed GM instrument pools:', error); }
  try { await ensureMidiReferencesTable(); } catch (error) { console.error('[DB] Failed to ensure MIDI references table:', error); }
  try { await ensureDrumMidiKitTables(); } catch (error) { console.error('[DB] Failed to ensure drum MIDI kit tables:', error); }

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
