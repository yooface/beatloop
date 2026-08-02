import { Router } from 'express';
import multer from 'multer';
import { v4 as uuidv4 } from 'uuid';
import { getPool } from '../../db/connection';
import path from 'path';
import fs from 'fs';
import { deleteUploadedAsset, saveUploadedAsset } from '../../services/object-storage.service';
import { config } from '../../config';

const UPLOAD_DIR = path.join(config.uploadDir, 'one-shots');

// Ensure upload dir exists
if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR, { recursive: true });

function isAllowedAudioFile(file: Express.Multer.File) {
  const ext = path.extname(file.originalname).toLowerCase();
  return ['.wav', '.mp3'].includes(ext);
}

function hasValidAudioHeader(buffer: Buffer) {
  const riff = buffer.subarray(0, 4).toString('ascii') === 'RIFF';
  const wave = buffer.subarray(8, 12).toString('ascii') === 'WAVE';
  const id3 = buffer.subarray(0, 3).toString('ascii') === 'ID3';
  const mp3Frame = buffer.length >= 2 && buffer[0] === 0xff && (buffer[1] & 0xe0) === 0xe0;
  return (riff && wave) || id3 || mp3Frame;
}

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (!isAllowedAudioFile(file)) {
      cb(new Error('Only .wav / .mp3 files are supported'));
      return;
    }
    cb(null, true);
  },
});

const router = Router();

// GET all (with pagination & optional role filter; pass all=true to disable pagination)
router.get('/', async (req, res) => {
  const all = req.query.all === 'true';
  const role = (req.query.role as string) || null;
  const params: any[] = role ? [role] : [];

  const [countRows] = await getPool().query(
    `SELECT COUNT(*) as total FROM one_shots ${role ? 'WHERE role = ?' : ''}`,
    params,
  ) as any;
  const total = countRows[0]?.total || 0;

  const [roleCounts] = await getPool().query(
    'SELECT role, COUNT(*) as count FROM one_shots GROUP BY role',
  ) as any;

  let rows: any;
  let page = 1;
  let pageSize = 20;

  if (all) {
    pageSize = total;
    [rows] = await getPool().query(
      `SELECT * FROM one_shots ${role ? 'WHERE role = ?' : ''} ORDER BY instrument_type, created_at DESC`,
      params,
    ) as any;
  } else {
    page = Math.max(1, parseInt(req.query.page as string) || 1);
    pageSize = Math.min(100, Math.max(1, parseInt(req.query.pageSize as string) || 20));
    const offset = (page - 1) * pageSize;
    [rows] = await getPool().query(
      `SELECT * FROM one_shots ${role ? 'WHERE role = ?' : ''} ORDER BY instrument_type, created_at DESC LIMIT ? OFFSET ?`,
      [...params, pageSize, offset],
    ) as any;
  }

  res.json({ oneShots: rows, total, page, pageSize, roleCounts });
});

// POST upload
router.post('/', upload.single('file'), async (req, res) => {
  const { instrument_type, role, name, key_root, key_root_midi, is_default, description } = req.body;
  if (!req.file) { res.status(400).json({ error: 'No file uploaded' }); return; }
  if (!instrument_type || !name) { res.status(400).json({ error: 'instrument_type and name required' }); return; }
  if (!hasValidAudioHeader(req.file.buffer)) {
    res.status(400).json({ error: 'Invalid audio file' });
    return;
  }

  const ext = path.extname(req.file.originalname).toLowerCase() || '.wav';
  const filename = `${uuidv4()}${ext}`;
  const filePath = await saveUploadedAsset({
    buffer: req.file.buffer,
    filename,
    contentType: req.file.mimetype,
    localDir: UPLOAD_DIR,
    localPublicPrefix: '/samples/one-shots',
    objectPrefix: process.env.TOS_ONE_SHOT_PREFIX || 'samples/one-shots',
  });

  const [result] = await getPool().query(
    `INSERT INTO one_shots (name, instrument_type, role, file_path, key_root, key_root_midi, is_default, description)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [name, instrument_type, role || '', filePath, key_root || 'C', parseInt(key_root_midi) || 60, is_default === 'true' ? 1 : 0, description || ''],
  ) as any;

  // If set as default, unset other defaults for this role
  if (is_default === 'true' && role) {
    await getPool().query(
      'UPDATE one_shots SET is_default = 0 WHERE role = ? AND id != ?',
      [role, result.insertId],
    );
  }

  res.status(201).json({ id: result.insertId, filePath });
});

// PUT edit
router.put('/:id', async (req, res) => {
  const { name, role, instrument_type, key_root, key_root_midi, is_default, description } = req.body;
  const fields: string[] = [];
  const values: any[] = [];
  if (name !== undefined) { fields.push('name = ?'); values.push(name); }
  if (role !== undefined) { fields.push('role = ?'); values.push(role); }
  if (instrument_type !== undefined) { fields.push('instrument_type = ?'); values.push(instrument_type); }
  if (key_root !== undefined) { fields.push('key_root = ?'); values.push(key_root); }
  if (key_root_midi !== undefined) { fields.push('key_root_midi = ?'); values.push(parseInt(key_root_midi)); }
  if (description !== undefined) { fields.push('description = ?'); values.push(description); }
  if (is_default !== undefined) {
    fields.push('is_default = ?'); values.push(is_default === 'true' ? 1 : 0);
    if (is_default === 'true') {
      const [row] = await getPool().query('SELECT role FROM one_shots WHERE id = ?', [req.params.id]) as any;
      if (row?.[0]?.role) {
        await getPool().query('UPDATE one_shots SET is_default = 0 WHERE role = ? AND id != ?', [row[0].role, req.params.id]);
      }
    }
  }
  if (fields.length > 0) {
    await getPool().query(`UPDATE one_shots SET ${fields.join(', ')} WHERE id = ?`, [...values, req.params.id]);
  }
  res.json({ ok: true });
});

// DELETE
router.delete('/:id', async (req, res) => {
  const [rows] = await getPool().query('SELECT file_path FROM one_shots WHERE id = ?', [req.params.id]) as any;
  if (rows[0]?.file_path) {
    await deleteUploadedAsset(rows[0].file_path, process.env.TOS_ONE_SHOT_PREFIX || 'samples/one-shots', UPLOAD_DIR);
  }
  await getPool().query('DELETE FROM one_shots WHERE id = ?', [req.params.id]);
  res.json({ ok: true });
});

// PUT set-default
router.put('/:id/set-default', async (req, res) => {
  const [rows] = await getPool().query('SELECT role FROM one_shots WHERE id = ?', [req.params.id]) as any;
  const role = rows?.[0]?.role;
  if (!role) { res.status(404).json({ error: 'Not found' }); return; }
  await getPool().query('UPDATE one_shots SET is_default = 0 WHERE role = ?', [role]);
  await getPool().query('UPDATE one_shots SET is_default = 1 WHERE id = ?', [req.params.id]);
  res.json({ ok: true });
});

export default router;
