import fs from 'fs';
import path from 'path';
import { parseMidi, type MidiEvent } from 'midi-file';
import { v4 as uuidv4 } from 'uuid';
import { getPool } from '../db/connection';
import type { NoteEvent } from '../types/composition';

export interface DrumMidiKit {
  id: string;
  styleId: string;
  name: string;
  enabled: boolean;
  quality: 'curated' | 'draft';
  rating: number;
  notes: string;
  parts: DrumMidiPart[];
  createdAt?: string;
  updatedAt?: string;
}

export interface DrumMidiPart {
  id: string;
  kitId: string;
  instrument: string;
  originalFileName: string;
  filePath: string;
  bpm: number;
  bars: number;
  noteCount: number;
  targetMidiNote: number;
  patternCard: string;
  notesJson: NoteEvent[];
  warnings: string[];
  createdAt?: string;
}

const DEFAULT_TARGET_MIDI_NOTE = 72; // C5，方便用户导入宿主后替换单音鼓采样。
const DEFAULT_BPM = 140;

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function roundBeat(value: number): number {
  return Math.round(value * 1000) / 1000;
}

function parseJson<T>(value: unknown, fallback: T): T {
  if (Array.isArray(value) || (value && typeof value === 'object')) return value as T;
  if (typeof value !== 'string' || !value.trim()) return fallback;
  try { return JSON.parse(value) as T; } catch { return fallback; }
}

function eventIsNoteOn(event: MidiEvent): event is MidiEvent & { type: 'noteOn'; channel: number; noteNumber: number; velocity: number } {
  return event.type === 'noteOn' && typeof (event as any).noteNumber === 'number';
}

function eventIsNoteOff(event: MidiEvent): event is MidiEvent & { type: 'noteOff'; channel: number; noteNumber: number; velocity: number } {
  return event.type === 'noteOff' && typeof (event as any).noteNumber === 'number';
}

function inferBpm(events: MidiEvent[]): number | undefined {
  const tempo = events.find(event => event.type === 'setTempo') as (MidiEvent & { microsecondsPerBeat?: number }) | undefined;
  if (!tempo?.microsecondsPerBeat) return undefined;
  return Math.round(60000000 / tempo.microsecondsPerBeat);
}

function analyzeDrumPart(filePath: string, input: { bpm?: number; bars?: number; targetMidiNote?: number }) {
  const bytes = fs.readFileSync(filePath);
  const midi = parseMidi(bytes);
  const ticksPerBeat = midi.header.ticksPerBeat || 480;
  const flattenedEvents = midi.tracks.flat();
  const bpm = input.bpm || inferBpm(flattenedEvents) || DEFAULT_BPM;
  const active = new Map<string, Array<{ tick: number; velocity: number }>>();
  const rawNotes: NoteEvent[] = [];

  for (const track of midi.tracks) {
    let absoluteTick = 0;
    for (const event of track) {
      absoluteTick += event.deltaTime || 0;
      if (eventIsNoteOn(event) && event.velocity > 0) {
        const key = `${event.channel}:${event.noteNumber}`;
        const stack = active.get(key) || [];
        stack.push({ tick: absoluteTick, velocity: event.velocity });
        active.set(key, stack);
      } else if (eventIsNoteOff(event) || (eventIsNoteOn(event) && event.velocity === 0)) {
        const key = `${(event as any).channel}:${(event as any).noteNumber}`;
        const stack = active.get(key);
        const start = stack?.shift();
        if (!start) continue;
        if (stack && stack.length === 0) active.delete(key);
        rawNotes.push({
          beat: roundBeat(start.tick / ticksPerBeat),
          duration: Math.max(0.0625, roundBeat((absoluteTick - start.tick) / ticksPerBeat)),
          midiNote: Number((event as any).noteNumber),
          velocity: clamp(start.velocity, 1, 127),
        });
      }
    }
  }

  rawNotes.sort((a, b) => a.beat - b.beat || b.velocity - a.velocity);
  const detectedBars = Math.max(1, Math.ceil(rawNotes.reduce((max, note) => Math.max(max, note.beat + note.duration), 0) / 4));
  const bars = clamp(Math.round(input.bars || detectedBars), 1, 32);
  const targetMidiNote = clamp(Math.round(input.targetMidiNote || DEFAULT_TARGET_MIDI_NOTE), 0, 127);
  const notes = rawNotes
    .filter(note => note.beat < bars * 4)
    .map(note => ({
      beat: roundBeat(note.beat),
      duration: roundBeat(note.duration),
      midiNote: targetMidiNote,
      velocity: note.velocity,
    }));

  const warnings: string[] = [];
  if (notes.length === 0) warnings.push('No note events found in this MIDI part.');

  const patternCard = buildDrumPatternCard({ notes, bpm, bars, targetMidiNote });
  return { bpm, bars, targetMidiNote, notes, patternCard, warnings };
}

function buildDrumPatternCard(input: { notes: NoteEvent[]; bpm: number; bars: number; targetMidiNote: number }): string {
  const notesPerBar = input.notes.length / Math.max(1, input.bars);
  const positions = input.notes
    .slice(0, 48)
    .map(note => {
      const bar = Math.floor(note.beat / 4) + 1;
      const beat = (note.beat % 4).toFixed(2);
      return `${bar}.${beat}@${note.velocity}`;
    });
  const gaps = input.notes.slice(1).map((note, index) => roundBeat(note.beat - input.notes[index].beat));
  const rollCount = gaps.filter(gap => gap > 0 && gap < 0.25).length;
  const offGrid = input.notes.filter(note => Math.abs(note.beat * 4 - Math.round(note.beat * 4)) > 0.03).length;
  return [
    `BPM: ${input.bpm}, BARS: ${input.bars}, TARGET_NOTE: C5 (${input.targetMidiNote})`,
    `DENSITY: about ${notesPerBar.toFixed(1)} hits per bar`,
    `FEEL: ${rollCount >= 3 ? 'contains rolls/retriggers' : 'straight or lightly varied'}; ${offGrid > input.notes.length * 0.25 ? 'syncopated/off-grid' : 'mostly grid-based'}`,
    `POSITIONS: ${positions.join(' ') || '-'}`,
  ].join('\n');
}

function rowToPart(row: any): DrumMidiPart {
  return {
    id: row.id,
    kitId: row.kit_id,
    instrument: row.instrument,
    originalFileName: row.original_file_name,
    filePath: row.file_path,
    bpm: Number(row.bpm || DEFAULT_BPM),
    bars: Number(row.bars || 1),
    noteCount: Number(row.note_count || 0),
    targetMidiNote: Number(row.target_midi_note || DEFAULT_TARGET_MIDI_NOTE),
    patternCard: row.pattern_card || '',
    notesJson: parseJson<NoteEvent[]>(row.notes_json, []),
    warnings: parseJson<string[]>(row.warnings, []),
    createdAt: row.created_at,
  };
}

function rowToKit(row: any, parts: DrumMidiPart[] = []): DrumMidiKit {
  return {
    id: row.id,
    styleId: row.style_id,
    name: row.name,
    enabled: row.enabled === 1 || row.enabled === true,
    quality: row.quality || 'curated',
    rating: Number(row.rating || 4),
    notes: row.notes || '',
    parts,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export async function ensureDrumMidiKitTables(): Promise<void> {
  await getPool().query(`CREATE TABLE IF NOT EXISTS style_drum_midi_kits (
    id VARCHAR(64) PRIMARY KEY,
    style_id VARCHAR(32) NOT NULL,
    name VARCHAR(128) NOT NULL,
    enabled TINYINT(1) NOT NULL DEFAULT 1,
    quality ENUM('curated','draft') NOT NULL DEFAULT 'curated',
    rating TINYINT NOT NULL DEFAULT 4,
    notes TEXT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_drum_midi_kit_style (style_id, enabled, quality, rating)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);

  await getPool().query(`CREATE TABLE IF NOT EXISTS style_drum_midi_parts (
    id VARCHAR(64) PRIMARY KEY,
    kit_id VARCHAR(64) NOT NULL,
    instrument VARCHAR(32) NOT NULL,
    original_file_name VARCHAR(255) NOT NULL,
    file_path VARCHAR(255) NOT NULL,
    bpm INT NOT NULL,
    bars INT NOT NULL,
    note_count INT NOT NULL,
    target_midi_note INT NOT NULL DEFAULT 72,
    pattern_card MEDIUMTEXT NOT NULL,
    notes_json JSON NOT NULL,
    warnings JSON NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_drum_midi_part_kit (kit_id, instrument),
    CONSTRAINT fk_style_drum_midi_parts_kit FOREIGN KEY (kit_id) REFERENCES style_drum_midi_kits(id) ON DELETE CASCADE
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);
}

export async function listDrumMidiKits(styleId: string): Promise<DrumMidiKit[]> {
  await ensureDrumMidiKitTables();
  const [kitRows] = await getPool().query(
    'SELECT * FROM style_drum_midi_kits WHERE style_id = ? ORDER BY enabled DESC, rating DESC, created_at DESC',
    [styleId],
  ) as any;
  if (kitRows.length === 0) return [];
  const kitIds = kitRows.map((row: any) => row.id);
  const [partRows] = await getPool().query(
    `SELECT * FROM style_drum_midi_parts WHERE kit_id IN (${kitIds.map(() => '?').join(',')}) ORDER BY instrument, created_at DESC`,
    kitIds,
  ) as any;
  const partsByKit = new Map<string, DrumMidiPart[]>();
  for (const row of partRows) {
    const part = rowToPart(row);
    partsByKit.set(part.kitId, [...(partsByKit.get(part.kitId) || []), part]);
  }
  return kitRows.map((row: any) => rowToKit(row, partsByKit.get(row.id) || []));
}

export async function createDrumMidiKit(input: { styleId: string; name?: string }): Promise<DrumMidiKit> {
  await ensureDrumMidiKitTables();
  const id = `drumkit_${uuidv4().slice(0, 12)}`;
  await getPool().query(
    'INSERT INTO style_drum_midi_kits (id, style_id, name) VALUES (?, ?, ?)',
    [id, input.styleId, input.name?.trim() || 'Drum MIDI Kit'],
  );
  const [rows] = await getPool().query('SELECT * FROM style_drum_midi_kits WHERE id = ?', [id]) as any;
  return rowToKit(rows[0], []);
}

export async function updateDrumMidiKit(id: string, patch: Partial<Pick<DrumMidiKit, 'name' | 'enabled' | 'quality' | 'rating' | 'notes'>>): Promise<DrumMidiKit | null> {
  await ensureDrumMidiKitTables();
  const fields: string[] = [];
  const values: unknown[] = [];
  if (patch.name !== undefined) { fields.push('name = ?'); values.push(patch.name); }
  if (patch.enabled !== undefined) { fields.push('enabled = ?'); values.push(patch.enabled ? 1 : 0); }
  if (patch.quality !== undefined) { fields.push('quality = ?'); values.push(patch.quality); }
  if (patch.rating !== undefined) { fields.push('rating = ?'); values.push(clamp(Math.round(Number(patch.rating)), 1, 5)); }
  if (patch.notes !== undefined) { fields.push('notes = ?'); values.push(patch.notes); }
  if (fields.length > 0) await getPool().query(`UPDATE style_drum_midi_kits SET ${fields.join(', ')} WHERE id = ?`, [...values, id]);
  const [rows] = await getPool().query('SELECT * FROM style_drum_midi_kits WHERE id = ?', [id]) as any;
  if (!rows[0]) return null;
  const [partRows] = await getPool().query('SELECT * FROM style_drum_midi_parts WHERE kit_id = ? ORDER BY instrument, created_at DESC', [id]) as any;
  return rowToKit(rows[0], partRows.map(rowToPart));
}

export async function deleteDrumMidiKit(id: string, uploadRoot: string): Promise<boolean> {
  await ensureDrumMidiKitTables();
  const [parts] = await getPool().query('SELECT file_path FROM style_drum_midi_parts WHERE kit_id = ?', [id]) as any;
  const [rows] = await getPool().query('SELECT id FROM style_drum_midi_kits WHERE id = ?', [id]) as any;
  if (!rows[0]) return false;
  for (const part of parts) {
    try { fs.unlinkSync(path.join(uploadRoot, path.basename(part.file_path))); } catch {}
  }
  await getPool().query('DELETE FROM style_drum_midi_kits WHERE id = ?', [id]);
  return true;
}

export async function createDrumMidiPart(input: {
  kitId: string;
  instrument: string;
  absoluteFilePath: string;
  publicFilePath: string;
  originalFileName: string;
  bpm?: number;
  bars?: number;
  targetMidiNote?: number;
}): Promise<DrumMidiPart> {
  await ensureDrumMidiKitTables();
  const id = `drumpart_${uuidv4().slice(0, 12)}`;
  const analysis = analyzeDrumPart(input.absoluteFilePath, input);
  await getPool().query(
    `INSERT INTO style_drum_midi_parts
     (id, kit_id, instrument, original_file_name, file_path, bpm, bars, note_count, target_midi_note, pattern_card, notes_json, warnings)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      id,
      input.kitId,
      input.instrument,
      input.originalFileName,
      input.publicFilePath,
      analysis.bpm,
      analysis.bars,
      analysis.notes.length,
      analysis.targetMidiNote,
      analysis.patternCard,
      JSON.stringify(analysis.notes),
      JSON.stringify(analysis.warnings),
    ],
  );
  const [rows] = await getPool().query('SELECT * FROM style_drum_midi_parts WHERE id = ?', [id]) as any;
  return rowToPart(rows[0]);
}

export async function deleteDrumMidiPart(id: string, uploadRoot: string): Promise<boolean> {
  await ensureDrumMidiKitTables();
  const [rows] = await getPool().query('SELECT file_path FROM style_drum_midi_parts WHERE id = ?', [id]) as any;
  if (!rows[0]) return false;
  try { fs.unlinkSync(path.join(uploadRoot, path.basename(rows[0].file_path))); } catch {}
  await getPool().query('DELETE FROM style_drum_midi_parts WHERE id = ?', [id]);
  return true;
}

export async function findCuratedDrumMidiKit(styleId: string): Promise<DrumMidiKit | null> {
  const kits = (await listDrumMidiKits(styleId))
    .filter(kit => kit.enabled && kit.quality === 'curated' && kit.rating >= 4 && kit.parts.length > 0);
  if (kits.length === 0) return null;
  return kits[Math.floor(Math.random() * kits.length)];
}

export async function compileDrumMidiKit(styleId: string, bars: number): Promise<Map<string, NoteEvent[]> | null> {
  const kit = await findCuratedDrumMidiKit(styleId);
  if (!kit) return null;
  const result = new Map<string, NoteEvent[]>();
  for (const part of kit.parts) {
    const sourceBars = Math.max(1, part.bars);
    const notes: NoteEvent[] = [];
    for (let bar = 0; bar < bars; bar += sourceBars) {
      const offset = bar * 4;
      for (const note of part.notesJson) {
        const beat = roundBeat(offset + note.beat);
        if (beat >= bars * 4) continue;
        notes.push({ ...note, beat });
      }
    }
    const previous = result.get(part.instrument) || [];
    result.set(part.instrument, [...previous, ...notes.filter(note => note.beat < bars * 4)]);
  }
  return result.size > 0 ? result : null;
}

export async function buildDrumMidiKitPromptDescription(styleId: string): Promise<string> {
  const kit = await findCuratedDrumMidiKit(styleId);
  if (!kit) return '';
  const lines = [
    '## Drum MIDI Reference Kit',
    `Selected kit: ${kit.name}`,
    'These uploaded drum MIDI parts are authentic rhythm references for this style.',
    'Use their timing, density, rolls, rests, and velocity feel when planning drum tracks.',
    'Backend compilation uses the selected MIDI parts for actual drum notes; keep drum tracks as placeholder tracks with matching types.',
    '',
  ];
  for (const part of kit.parts) {
    lines.push(`### ${part.instrument}`);
    lines.push(part.patternCard);
    lines.push('');
  }
  return lines.join('\n');
}
