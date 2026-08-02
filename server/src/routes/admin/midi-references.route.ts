import { Router } from 'express';
import multer from 'multer';
import { v4 as uuidv4 } from 'uuid';
import path from 'path';
import fs from 'fs';
import {
  createMidiReference,
  deleteMidiReference,
  listMidiReferences,
  updateMidiReference,
} from '../../services/midi-reference.service';
import { config } from '../../config';

const UPLOAD_DIR = path.join(config.uploadDir, 'midi-references');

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
    const styleId = typeof req.query.styleId === 'string' ? req.query.styleId : undefined;
    const subStyleId = typeof req.query.subStyleId === 'string' ? req.query.subStyleId : undefined;
    const references = await listMidiReferences(styleId, subStyleId);
    res.json({ references });
  } catch (error) {
    next(error);
  }
});

router.post('/', upload.single('file'), async (req, res, next) => {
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

    const styleId = typeof req.body.styleId === 'string' ? req.body.styleId.trim() : '';
    const subStyleId = typeof req.body.subStyleId === 'string' ? req.body.subStyleId.trim() : '';
    if (!styleId || !subStyleId) {
      res.status(400).json({ error: 'styleId and subStyleId are required' });
      return;
    }

    const reference = await createMidiReference({
      absoluteFilePath: req.file.path,
      publicFilePath: `/samples/midi-references/${req.file.filename}`,
      originalFileName: req.file.originalname,
      styleId,
      subStyleId,
      title: typeof req.body.title === 'string' ? req.body.title : undefined,
      key: typeof req.body.key === 'string' ? req.body.key : undefined,
      bpm: req.body.bpm ? Number(req.body.bpm) : undefined,
      bars: req.body.bars ? Number(req.body.bars) : undefined,
      quality: req.body.quality === 'dev-placeholder' ? 'dev-placeholder' : 'curated',
      enabled: req.body.enabled !== 'false',
    });

    res.status(201).json({ reference });
  } catch (error) {
    next(error);
  }
});

router.put('/:id', async (req, res, next) => {
  try {
    const updated = await updateMidiReference(req.params.id, {
      enabled: req.body.enabled,
      title: req.body.title,
      quality: req.body.quality,
      loopType: req.body.loopType,
      layout: req.body.layout,
      rating: req.body.rating,
      approved: req.body.approved,
      tags: req.body.tags,
      notes: req.body.notes,
    });
    if (!updated) {
      res.status(404).json({ error: 'MIDI reference not found' });
      return;
    }
    res.json({ reference: updated });
  } catch (error) {
    next(error);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const ok = await deleteMidiReference(req.params.id, UPLOAD_DIR);
    if (!ok) {
      res.status(404).json({ error: 'MIDI reference not found' });
      return;
    }
    res.json({ ok: true });
  } catch (error) {
    next(error);
  }
});

export default router;
