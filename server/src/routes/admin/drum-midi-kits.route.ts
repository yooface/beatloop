import { Router } from 'express';
import multer from 'multer';
import { v4 as uuidv4 } from 'uuid';
import path from 'path';
import fs from 'fs';
import {
  createDrumMidiKit,
  createDrumMidiPart,
  deleteDrumMidiKit,
  deleteDrumMidiPart,
  listDrumMidiKits,
  updateDrumMidiKit,
} from '../../services/drum-midi-kit.service';
import { config } from '../../config';

const UPLOAD_DIR = path.join(config.uploadDir, 'drum-midi-kits');
if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const storage = multer.diskStorage({
  destination: UPLOAD_DIR,
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase() || '.mid';
    cb(null, `${uuidv4()}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 2 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (ext !== '.mid' && ext !== '.midi') {
      cb(new Error('Only .mid / .midi files are supported'));
      return;
    }
    cb(null, true);
  },
});

function hasValidMidiHeader(filePath: string) {
  const header = fs.readFileSync(filePath).subarray(0, 4).toString('ascii');
  return header === 'MThd';
}

const router = Router();

router.get('/', async (req, res, next) => {
  try {
    const styleId = typeof req.query.styleId === 'string' ? req.query.styleId : '';
    if (!styleId) {
      res.status(400).json({ error: 'styleId is required' });
      return;
    }
    const kits = await listDrumMidiKits(styleId);
    res.json({ kits });
  } catch (error) {
    next(error);
  }
});

router.post('/', async (req, res, next) => {
  try {
    const styleId = typeof req.body.styleId === 'string' ? req.body.styleId.trim() : '';
    if (!styleId) {
      res.status(400).json({ error: 'styleId is required' });
      return;
    }
    const kit = await createDrumMidiKit({
      styleId,
      name: typeof req.body.name === 'string' ? req.body.name : undefined,
    });
    res.status(201).json({ kit });
  } catch (error) {
    next(error);
  }
});

router.put('/:id', async (req, res, next) => {
  try {
    const kit = await updateDrumMidiKit(req.params.id, {
      name: req.body.name,
      enabled: req.body.enabled,
      quality: req.body.quality,
      rating: req.body.rating,
      notes: req.body.notes,
    });
    if (!kit) {
      res.status(404).json({ error: 'Drum MIDI kit not found' });
      return;
    }
    res.json({ kit });
  } catch (error) {
    next(error);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const ok = await deleteDrumMidiKit(req.params.id, UPLOAD_DIR);
    if (!ok) {
      res.status(404).json({ error: 'Drum MIDI kit not found' });
      return;
    }
    res.json({ ok: true });
  } catch (error) {
    next(error);
  }
});

router.post('/:id/parts', upload.single('file'), async (req, res, next) => {
  try {
    if (!req.file) {
      res.status(400).json({ error: 'No MIDI file uploaded' });
      return;
    }
    if (!hasValidMidiHeader(req.file.path)) {
      try { fs.unlinkSync(req.file.path); } catch { /* noop */ }
      res.status(400).json({ error: 'Invalid MIDI file' });
      return;
    }
    const instrument = typeof req.body.instrument === 'string' ? req.body.instrument.trim() : '';
    if (!instrument) {
      res.status(400).json({ error: 'instrument is required' });
      return;
    }
    const part = await createDrumMidiPart({
      kitId: req.params.id,
      instrument,
      absoluteFilePath: req.file.path,
      publicFilePath: `/samples/drum-midi-kits/${req.file.filename}`,
      originalFileName: req.file.originalname,
      bpm: req.body.bpm ? Number(req.body.bpm) : undefined,
      bars: req.body.bars ? Number(req.body.bars) : undefined,
      targetMidiNote: req.body.targetMidiNote ? Number(req.body.targetMidiNote) : undefined,
    });
    res.status(201).json({ part });
  } catch (error) {
    next(error);
  }
});

router.delete('/parts/:partId', async (req, res, next) => {
  try {
    const ok = await deleteDrumMidiPart(req.params.partId, UPLOAD_DIR);
    if (!ok) {
      res.status(404).json({ error: 'Drum MIDI part not found' });
      return;
    }
    res.json({ ok: true });
  } catch (error) {
    next(error);
  }
});

export default router;
