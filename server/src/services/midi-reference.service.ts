import fs from 'fs';
import path from 'path';
import { parseMidi, type MidiEvent } from 'midi-file';
import { v4 as uuidv4 } from 'uuid';
import { getPool } from '../db/connection';
import { getStyleById, styleRowToPreset } from '../db/repositories';
import { getSubStylePreset } from '../data/style-presets';

export type MidiReferenceQuality = 'curated' | 'dev-placeholder';
export type ReferenceLoopType = 'hook_melody' | 'arp_loop' | 'chord_melody' | 'unknown';

export interface MidiReference {
  id: string;
  styleId: string;
  subStyleId: string;
  title: string;
  originalFileName: string;
  filePath: string;
  key: string;
  bpm: number;
  bars: number;
  quality: MidiReferenceQuality;
  enabled: boolean;
  loopType: ReferenceLoopType;
  layout: ReferenceLayout;
  rating: number;
  approved: boolean;
  tags: string[];
  notes?: string;
  patternCard: string;
  melodyDsl: string[];
  analysisJson: MidiReferenceAnalysis;
  warnings: string[];
  createdAt?: string;
  updatedAt?: string;
}

export interface MidiReferenceAnalysis {
  ticksPerBeat: number;
  trackCount: number;
  noteCount: number;
  bpm: number;
  bars: number;
  key: string;
  loopType: ReferenceLoopType;
  range: string;
  layout: ReferenceLayout;
  densities: ReferenceDensities;
  chords: string[];
  notes: AnalyzedMidiNote[];
  warnings: string[];
}

export type NoteDslRole =
  | 'topline'
  | 'hook'
  | 'arp'
  | 'harmony'
  | 'low_harmony'
  | 'ornament'
  | 'landing'
  | 'repeat'
  | 'resolve';

export type ReferenceLayout = 'single_line' | 'arp_with_topline' | 'integrated_chord_melody';

export function loopTypeFromLayout(layout: ReferenceLayout | string | undefined): ReferenceLoopType {
  if (layout === 'single_line') return 'hook_melody';
  if (layout === 'arp_with_topline') return 'arp_loop';
  if (layout === 'integrated_chord_melody') return 'chord_melody';
  return 'unknown';
}

export function layoutFromLoopType(loopType: ReferenceLoopType | string | undefined): ReferenceLayout | null {
  if (loopType === 'hook_melody') return 'single_line';
  if (loopType === 'arp_loop') return 'arp_with_topline';
  if (loopType === 'chord_melody') return 'integrated_chord_melody';
  return null;
}

export interface ReferenceDensities {
  topline: number;
  arp: number;
  harmony: number;
  total: number;
}

export interface AnalyzedMidiNote {
  startBeat: number;
  bar: number;
  beat: number;
  duration: number;
  midiNote: number;
  velocity: number;
  degree: string;
  octave: number;
  role: NoteDslRole;
}

interface AnalyzeOptions {
  styleId: string;
  subStyleId: string;
  originalFileName?: string;
  key?: string;
  bpm?: number;
  bars?: number;
}

const NOTE_PC: Record<string, number> = {
  C: 0, 'C#': 1, Db: 1, D: 2, 'D#': 3, Eb: 3, E: 4, F: 5,
  'F#': 6, Gb: 6, G: 7, 'G#': 8, Ab: 8, A: 9, 'A#': 10, Bb: 10, B: 11,
};

const DEGREE_BY_PC: Record<number, string> = {
  0: '1',
  1: 'b2',
  2: '2',
  3: 'b3',
  4: '3',
  5: '4',
  6: 'b5',
  7: '5',
  8: 'b6',
  9: '6',
  10: 'b7',
  11: '7',
};

const DEFAULT_CHORDS = ['i', 'VI', 'III', 'VII', 'i', 'VI', 'III', 'VII'];

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function roundBeat(value: number): number {
  return Math.round(value * 1000) / 1000;
}

function parseRootPc(key: string): number {
  const root = key.trim().split(/\s+/)[0] || 'F';
  return NOTE_PC[root] ?? 5;
}

function pc(value: number): number {
  return ((value % 12) + 12) % 12;
}

function midiToNoteName(note: number): string {
  const names = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
  return `${names[pc(note)]}${Math.floor(note / 12) - 1}`;
}

function midiNoteToDegree(note: number, key: string): string {
  return DEGREE_BY_PC[pc(note - parseRootPc(key))] || '1';
}

function eventIsNoteOn(event: MidiEvent): event is MidiEvent & { type: 'noteOn'; channel: number; noteNumber: number; velocity: number } {
  return event.type === 'noteOn' && typeof (event as any).noteNumber === 'number';
}

function eventIsNoteOff(event: MidiEvent): event is MidiEvent & { type: 'noteOff'; channel: number; noteNumber: number; velocity: number } {
  return event.type === 'noteOff' && typeof (event as any).noteNumber === 'number';
}

async function getStyleDefaults(styleId: string, subStyleId: string) {
  try {
    const row = await getStyleById(subStyleId, true);
    if (row) {
      const preset = styleRowToPreset(row);
      return {
        key: preset.keys[0] || 'F minor',
        bpm: preset.bpm.default || 140,
        chords: preset.commonProgressions[0] || DEFAULT_CHORDS,
      };
    }
  } catch {
    // fall through to static preset
  }

  const preset = getSubStylePreset(subStyleId);
  return {
    key: preset?.keys[0] || 'F minor',
    bpm: preset?.bpm.default || 140,
    chords: preset?.commonProgressions[0] || DEFAULT_CHORDS,
  };
}

function inferMetadataFromFileName(fileName?: string): { bpm?: number; key?: string } {
  const source = fileName || '';
  const bpmMatch = source.match(/(?:^|[^0-9])([4-9][0-9]|1[0-9]{2}|2[0-3][0-9])\s*bpm\b/i);
  const keyMatch = source.match(/\b([A-G](?:#|b)?)(?:\s|-|_)?(maj(?:or)?|min(?:or)?|m|major|minor)\b/i);
  const modeRaw = keyMatch?.[2]?.toLowerCase() || '';
  return {
    bpm: bpmMatch ? Number(bpmMatch[1]) : undefined,
    key: keyMatch ? `${keyMatch[1]} ${modeRaw.startsWith('maj') || modeRaw === 'major' ? 'major' : 'minor'}` : undefined,
  };
}

function inferMinorKeyFromNotes(rawNotes: Array<{ midiNote: number; durationTicks: number; velocity: number }>): string | undefined {
  if (rawNotes.length < 4) return undefined;
  const minorProfile = [6.33, 2.68, 3.52, 5.38, 2.6, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17];
  const names = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
  const histogram = new Array(12).fill(0);
  for (const note of rawNotes) {
    histogram[pc(note.midiNote)] += Math.max(1, note.durationTicks) * Math.max(1, note.velocity);
  }
  let bestRoot = 0;
  let bestScore = -Infinity;
  for (let root = 0; root < 12; root++) {
    const score = minorProfile.reduce((sum, weight, degreePc) => sum + weight * histogram[pc(root + degreePc)], 0);
    if (score > bestScore) {
      bestScore = score;
      bestRoot = root;
    }
  }
  return `${names[bestRoot]} minor`;
}

function roleDensityLabel(value: number, kind: 'topline' | 'arp' | 'harmony' | 'total'): string {
  if (kind === 'harmony') {
    if (value <= 1.5) return 'sparse';
    if (value <= 4) return 'medium';
    return 'active';
  }
  if (value <= 3) return 'sparse';
  if (value <= 6) return 'medium';
  return 'active';
}

function startKey(note: Pick<AnalyzedMidiNote, 'startBeat'>): string {
  return note.startBeat.toFixed(3);
}

function classifyNoteRoles(notes: Array<Omit<AnalyzedMidiNote, 'role'>>): AnalyzedMidiNote[] {
  const byStart = new Map<string, Array<Omit<AnalyzedMidiNote, 'role'>>>();
  for (const note of notes) {
    const key = startKey(note);
    if (!byStart.has(key)) byStart.set(key, []);
    byStart.get(key)!.push(note);
  }

  const byBar = new Map<number, Array<Omit<AnalyzedMidiNote, 'role'>>>();
  for (const note of notes) {
    if (!byBar.has(note.bar)) byBar.set(note.bar, []);
    byBar.get(note.bar)!.push(note);
  }
  for (const list of byBar.values()) list.sort((a, b) => a.startBeat - b.startBeat || a.midiNote - b.midiNote);

  return notes.map((note, index): AnalyzedMidiNote => {
    const stack = byStart.get(startKey(note)) || [];
    const sortedStack = [...stack].sort((a, b) => b.midiNote - a.midiNote);
    const isStacked = stack.length >= 3;
    const isTopOfStack = sortedStack[0] === note;
    const barNotes = byBar.get(note.bar) || [];
    const lastInBar = barNotes[barNotes.length - 1] === note;
    const next = notes[index + 1];
    const prev = notes[index - 1];
    const nearShortNeighbor = note.duration <= 0.75 && (
      (!!next && next.startBeat - note.startBeat <= 0.75 && next.octave >= 4) ||
      (!!prev && note.startBeat - prev.startBeat <= 0.75 && prev.octave >= 4)
    );

    let role: NoteDslRole;
    if (lastInBar && note.beat >= 2.5 && note.octave >= 4) {
      role = 'landing';
    } else if (note.octave <= 3 && note.duration >= 1) {
      role = 'low_harmony';
    } else if (isStacked && isTopOfStack && note.duration <= 1) {
      role = note.beat % 1 !== 0 ? 'topline' : 'hook';
    } else if (isStacked) {
      role = note.duration >= 1 ? 'harmony' : 'arp';
    } else if (note.duration >= 2) {
      role = note.octave <= 3 ? 'low_harmony' : 'harmony';
    } else if (nearShortNeighbor) {
      role = note.octave >= 5 ? 'hook' : 'arp';
    } else if (note.octave >= 5) {
      role = note.beat % 1 !== 0 ? 'topline' : 'hook';
    } else {
      role = note.duration >= 1 ? 'resolve' : 'arp';
    }

    return { ...note, role };
  });
}

function computeDensities(notes: AnalyzedMidiNote[], bars: number): ReferenceDensities {
  const count = (roles: NoteDslRole[]) => notes.filter(note => roles.includes(note.role)).length / Math.max(1, bars);
  return {
    topline: Math.round(count(['topline', 'hook', 'landing']) * 10) / 10,
    arp: Math.round(count(['arp', 'ornament', 'repeat']) * 10) / 10,
    harmony: Math.round(count(['harmony', 'low_harmony', 'resolve']) * 10) / 10,
    total: Math.round((notes.length / Math.max(1, bars)) * 10) / 10,
  };
}

function detectLayout(notes: AnalyzedMidiNote[], bars: number): ReferenceLayout {
  const byStart = new Map<string, AnalyzedMidiNote[]>();
  for (const note of notes) {
    const key = startKey(note);
    if (!byStart.has(key)) byStart.set(key, []);
    byStart.get(key)!.push(note);
  }
  const stackedStarts = [...byStart.values()].filter(stack => stack.length >= 3);
  const longStackedStarts = stackedStarts.filter(stack => stack.some(note => note.duration >= 1.5));
  const shortActive = notes.filter(note => ['arp', 'hook', 'topline'].includes(note.role) && note.duration <= 0.75).length / Math.max(1, bars);
  const harmonyDensity = notes.filter(note => ['harmony', 'low_harmony', 'resolve'].includes(note.role)).length / Math.max(1, bars);

  if (longStackedStarts.length >= Math.max(2, Math.ceil(bars * 0.25)) || harmonyDensity >= 3) {
    return 'integrated_chord_melody';
  }
  if (shortActive >= 3 || stackedStarts.length >= Math.max(2, Math.ceil(bars * 0.2))) {
    return 'arp_with_topline';
  }
  return 'single_line';
}

function buildNoteDsl(notes: AnalyzedMidiNote[]): string[] {
  const byBar = new Map<number, AnalyzedMidiNote[]>();
  for (const note of notes) {
    if (!byBar.has(note.bar)) byBar.set(note.bar, []);
    byBar.get(note.bar)!.push(note);
  }
  for (const list of byBar.values()) list.sort((a, b) => a.beat - b.beat);

  return notes
    .slice()
    .sort((a, b) => a.startBeat - b.startBeat)
    .map(note => {
      const beat = note.beat.toFixed(2);
      const duration = Math.max(0.125, note.duration).toFixed(3).replace(/0+$/, '').replace(/\.$/, '');
      return `${note.bar}.${beat}:${note.degree}@${note.octave}:${duration}:${note.velocity}:${note.role}`;
    });
}

function formatBeat(value: number): string {
  return value.toFixed(2).replace(/0+$/, '').replace(/\.$/, '');
}

function summarizeStarts(notes: AnalyzedMidiNote[], roles: NoteDslRole[], bars: number): string {
  const byBar = new Map<number, number[]>();
  for (const note of notes) {
    if (!roles.includes(note.role)) continue;
    if (!byBar.has(note.bar)) byBar.set(note.bar, []);
    const starts = byBar.get(note.bar)!;
    const rounded = Math.round(note.beat * 4) / 4;
    if (!starts.some(start => Math.abs(start - rounded) < 0.01)) starts.push(rounded);
  }
  const parts = [...byBar.entries()]
    .sort((a, b) => a[0] - b[0])
    .slice(0, Math.min(bars, 6))
    .map(([bar, starts]) => `bar ${bar}: ${starts.sort((a, b) => a - b).map(formatBeat).join(', ')}`);
  return parts.length ? parts.join(' | ') : 'sparse starts, leave rests';
}

function buildHarmonicRhythmSummary(notes: AnalyzedMidiNote[], bars: number): string {
  const byStart = new Map<string, AnalyzedMidiNote[]>();
  for (const note of notes) {
    const key = `${note.bar}.${formatBeat(Math.round(note.beat * 4) / 4)}`;
    if (!byStart.has(key)) byStart.set(key, []);
    byStart.get(key)!.push(note);
  }

  const events = [...byStart.entries()]
    .map(([key, stack]) => {
      const harmonicNotes = stack.filter(note => ['harmony', 'low_harmony', 'resolve', 'arp'].includes(note.role));
      const longCount = harmonicNotes.filter(note => note.duration >= 1).length;
      const stackSize = harmonicNotes.length;
      if (stackSize < 2 && longCount === 0) return null;
      const [barText, beatText] = key.split('.');
      return {
        bar: Number(barText),
        beat: Number(beatText),
        stackSize,
        longCount,
      };
    })
    .filter((event): event is { bar: number; beat: number; stackSize: number; longCount: number } => Boolean(event))
    .sort((a, b) => a.bar - b.bar || a.beat - b.beat)
    .slice(0, 10);

  if (events.length === 0) return 'mostly melodic; avoid forcing full-bar block chords';
  const offbeat = events.filter(event => Math.abs(event.beat - Math.round(event.beat)) > 0.01).length;
  const longAnchors = events.filter(event => event.longCount >= 2).length;
  const starts = events.map(event => `bar ${event.bar} beat ${formatBeat(event.beat)}${event.stackSize >= 3 ? ' stack' : ''}`).join(' | ');
  const feel = offbeat >= Math.max(1, events.length * 0.3)
    ? 'syncopated chord entries'
    : longAnchors > 0
      ? 'long anchors with occasional chord movement'
      : 'short harmonic punctuations';
  return `${feel}: ${starts}`;
}

function buildMotifLogicSummary(notes: AnalyzedMidiNote[], bars: number): string {
  const topline = notes
    .filter(note => ['topline', 'hook', 'landing'].includes(note.role))
    .sort((a, b) => a.startBeat - b.startBeat);
  const firstHalf = topline.filter(note => note.bar <= Math.ceil(bars / 2));
  const secondHalf = topline.filter(note => note.bar > Math.ceil(bars / 2));
  const firstDegrees = firstHalf.slice(0, 8).map(note => note.degree).join('-') || 'few top notes';
  const secondDegrees = secondHalf.slice(0, 8).map(note => note.degree).join('-') || 'variation/answer';
  const starts = summarizeStarts(topline, ['topline', 'hook', 'landing'], bars);
  return `core cells use degrees ${firstDegrees}; later answer/variation ${secondDegrees}; topline starts: ${starts}`;
}

function buildPhraseArcSummary(notes: AnalyzedMidiNote[], bars: number): string {
  const perBar = new Map<number, number>();
  for (const note of notes) perBar.set(note.bar, (perBar.get(note.bar) || 0) + 1);
  const density = Array.from({ length: bars }, (_, index) => perBar.get(index + 1) || 0);
  const maxDensity = Math.max(1, ...density);
  const densText = density
    .slice(0, Math.min(8, density.length))
    .map((count, index) => `bar ${index + 1}:${count}`)
    .join(' ');
  const peakBar = density.findIndex(count => count === maxDensity) + 1;
  const lastBarNotes = notes.filter(note => note.bar === bars).sort((a, b) => a.beat - b.beat);
  const endings = lastBarNotes.slice(-4).map(note => `${note.degree}@${formatBeat(note.beat)}`).join(', ') || 'simple loop-back';
  return `${densText}; peak around bar ${peakBar}; ending gestures ${endings}`;
}

function buildPatternCard(input: {
  styleId: string;
  subStyleId: string;
  key: string;
  bpm: number;
  bars: number;
  chords: string[];
  notes: AnalyzedMidiNote[];
}): string {
  const notes = input.notes;
  const noteCount = notes.length;
  const densities = computeDensities(notes, input.bars);
  const layout = detectLayout(notes, input.bars);
  const range = notes.length > 0
    ? `${midiToNoteName(Math.min(...notes.map(n => n.midiNote)))}-${midiToNoteName(Math.max(...notes.map(n => n.midiNote)))}`
    : 'C4-C6';
  const offGrid = notes.filter(n => Math.abs(n.beat - Math.round(n.beat)) > 0.01).length;
  const landingDegrees = notes
    .filter(n => n.bar % 2 === 0 && n.beat >= 2)
    .map(n => n.degree)
    .slice(-6);
  const feel = densities.total <= 3
    ? 'dark, catchy, sparse, bouncy'
    : densities.total > 6
      ? 'dark, catchy, active, bouncy'
      : 'dark, catchy, repetitive, bouncy';
  const texture = layout === 'integrated_chord_melody'
    ? 'integrated chord-melody'
    : layout === 'arp_with_topline'
      ? 'arp with topline'
      : 'single-line hook';

  return [
    `STYLE: ${input.subStyleId}`,
    `KEY: ${input.key}`,
    `BPM: ${input.bpm}`,
    `BARS: ${input.bars}`,
    `CHORDS: ${input.chords.join(' | ')}`,
    `FORM: A A' B A''`,
    `LAYOUT: ${layout}`,
    `TEXTURE: ${texture}`,
    `DENSITY:`,
    `- topline: ${roleDensityLabel(densities.topline, 'topline')}, about ${densities.topline} notes per bar`,
    `- arp/harmony: ${roleDensityLabel(densities.arp + densities.harmony, 'arp')}, about ${Math.round((densities.arp + densities.harmony) * 10) / 10} notes per bar`,
    `- harmony: ${roleDensityLabel(densities.harmony, 'harmony')}, about ${densities.harmony} notes per bar`,
    `- total: ${roleDensityLabel(densities.total, 'total')}, about ${densities.total} notes per bar`,
    `RANGE: ${range}`,
    `FEEL: ${feel}`,
    `MOTIF: short 1-bar or 2-bar motif repeated with small variation`,
    `MOTIF LOGIC: ${buildMotifLogicSummary(notes, input.bars)}`,
    `HARMONIC RHYTHM: ${buildHarmonicRhythmSummary(notes, input.bars)}`,
    `PHRASE ARC: ${buildPhraseArcSummary(notes, input.bars)}`,
    `RHYTHM: ${offGrid / Math.max(1, noteCount) > 0.35 ? 'syncopated starts, ' : ''}leaves space for drums and 808`,
    `LANDING: phrase endings often land on ${[...new Set(landingDegrees.length ? landingDegrees : ['1', 'b3', '5', 'b7'])].join(', ')}`,
    `VARIATION: octave jumps, note omission, rhythmic displacement, soft turnaround`,
    `SUMMARY: catchy minor-key ${input.subStyleId} melody loop with strong motif, repetition, and space for 808/drums`,
  ].join('\n');
}

export async function analyzeMidiReference(filePath: string, options: AnalyzeOptions): Promise<{
  analysis: MidiReferenceAnalysis;
  patternCard: string;
  melodyDsl: string[];
}> {
  const defaults = await getStyleDefaults(options.styleId, options.subStyleId);
  const fileHints = inferMetadataFromFileName(options.originalFileName || path.basename(filePath));
  const data = fs.readFileSync(filePath);
  const midi = parseMidi(data);
  const ticksPerBeat = midi.header.ticksPerBeat || midi.header.timeDivision || 480;
  const warnings: string[] = [];
  let tempoBpm: number | null = null;
  const rawNotes: Array<{ startTick: number; durationTicks: number; midiNote: number; velocity: number; trackIndex: number; channel: number }> = [];
  const tracksWithNotes = new Set<number>();

  midi.tracks.forEach((track, trackIndex) => {
    let absTick = 0;
    const active = new Map<string, Array<{ startTick: number; velocity: number; channel: number }>>();

    for (const event of track) {
      absTick += event.deltaTime || 0;
      if (event.type === 'setTempo' && tempoBpm === null) {
        tempoBpm = Math.round(60000000 / event.microsecondsPerBeat);
      }

      if (eventIsNoteOn(event) && event.velocity > 0) {
        if (event.channel === 9) continue;
        const key = `${event.channel}:${event.noteNumber}`;
        const stack = active.get(key) || [];
        stack.push({ startTick: absTick, velocity: event.velocity, channel: event.channel });
        active.set(key, stack);
        tracksWithNotes.add(trackIndex);
      } else if (eventIsNoteOff(event) || (eventIsNoteOn(event) && event.velocity === 0)) {
        const anyEvent = event as any;
        if (anyEvent.channel === 9) continue;
        const key = `${anyEvent.channel}:${anyEvent.noteNumber}`;
        const stack = active.get(key);
        const started = stack?.shift();
        if (!started) continue;
        if (stack && stack.length === 0) active.delete(key);
        const durationTicks = Math.max(1, absTick - started.startTick);
        rawNotes.push({
          startTick: started.startTick,
          durationTicks,
          midiNote: anyEvent.noteNumber,
          velocity: clamp(started.velocity, 1, 127),
          trackIndex,
          channel: started.channel,
        });
      }
    }
  });

  if (tracksWithNotes.size > 1) warnings.push('multiple tracks detected');
  const key = options.key?.trim() || fileHints.key || inferMinorKeyFromNotes(rawNotes) || defaults.key || 'F minor';
  const bpm = clamp(Math.round(options.bpm || tempoBpm || fileHints.bpm || defaults.bpm || 140), 40, 240);
  const lastBeat = rawNotes.length > 0
    ? Math.max(...rawNotes.map(note => (note.startTick + note.durationTicks) / ticksPerBeat))
    : 32;
  const bars = clamp(options.bars || Math.ceil(lastBeat / 4) || 8, 1, 32);
  if (bars > 8) warnings.push('bars too long');

  const notesWithoutRoles = rawNotes
    .sort((a, b) => a.startTick - b.startTick)
    .map((note): Omit<AnalyzedMidiNote, 'role'> => {
      const startBeat = roundBeat(note.startTick / ticksPerBeat);
      const bar = Math.floor(startBeat / 4) + 1;
      const beat = roundBeat(startBeat - (bar - 1) * 4);
      return {
        startBeat,
        bar,
        beat,
        duration: Math.max(0.125, roundBeat(note.durationTicks / ticksPerBeat)),
        midiNote: clamp(note.midiNote, 0, 127),
        velocity: clamp(note.velocity, 1, 127),
        degree: midiNoteToDegree(note.midiNote, key),
        octave: clamp(Math.floor(note.midiNote / 12) - 1, 3, 6),
      };
    })
    .filter(note => note.bar <= bars);
  const notes = classifyNoteRoles(notesWithoutRoles);

  const notesPerBar = notes.length / Math.max(1, bars);
  if (notes.length > 64 || notesPerBar > 8) warnings.push('too many notes');
  if (notesPerBar > 0 && notesPerBar > 7) warnings.push('possible chord file instead of melody file');
  const occupiedSixteenths = new Set(notes.map(note => Math.round(note.startBeat * 4)));
  const totalSixteenths = bars * 16;
  if (occupiedSixteenths.size / Math.max(1, totalSixteenths) > 0.65) warnings.push('no obvious rests');

  const chords = (defaults.chords.length ? defaults.chords : DEFAULT_CHORDS).slice(0, bars);
  while (chords.length < bars) chords.push(chords[chords.length % Math.max(1, chords.length)] || 'i');
  const melodyDsl = buildNoteDsl(notes);
  const layout = detectLayout(notes, bars);
  const loopType = loopTypeFromLayout(layout);
  const patternCard = buildPatternCard({
    styleId: options.styleId,
    subStyleId: options.subStyleId,
    key,
    bpm,
    bars,
    chords,
    notes,
  });

  const pitches = notes.map(note => note.midiNote);
  const analysis: MidiReferenceAnalysis = {
    ticksPerBeat,
    trackCount: midi.tracks.length,
    noteCount: notes.length,
    bpm,
    bars,
    key,
    loopType,
    range: pitches.length ? `${midiToNoteName(Math.min(...pitches))}-${midiToNoteName(Math.max(...pitches))}` : 'C4-C6',
    layout,
    densities: computeDensities(notes, bars),
    chords,
    notes,
    warnings,
  };

  return { analysis, patternCard, melodyDsl };
}

export async function ensureMidiReferencesTable(): Promise<void> {
  await getPool().query(`CREATE TABLE IF NOT EXISTS style_midi_references (
    id VARCHAR(64) PRIMARY KEY,
    style_id VARCHAR(32) NOT NULL,
    sub_style_id VARCHAR(32) NOT NULL,
    title VARCHAR(128) NOT NULL,
    original_file_name VARCHAR(255) NOT NULL,
    file_path VARCHAR(255) NOT NULL,
    \`key\` VARCHAR(32) NOT NULL,
    bpm INT NOT NULL,
    bars INT NOT NULL,
    quality ENUM('curated','dev-placeholder') NOT NULL DEFAULT 'curated',
    enabled TINYINT(1) NOT NULL DEFAULT 1,
    loop_type ENUM('hook_melody','arp_loop','chord_melody','unknown') NOT NULL DEFAULT 'unknown',
    layout ENUM('single_line','arp_with_topline','integrated_chord_melody') NOT NULL DEFAULT 'single_line',
    rating TINYINT NOT NULL DEFAULT 4,
    approved TINYINT(1) NOT NULL DEFAULT 1,
    tags JSON NULL,
    notes TEXT NULL,
    pattern_card MEDIUMTEXT NOT NULL,
    melody_dsl JSON NOT NULL,
    analysis_json JSON NOT NULL,
    warnings JSON NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_reference_style (style_id, sub_style_id, enabled, quality)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);
  await getPool().query(
    `UPDATE style_midi_references SET sub_style_id = 'trap' WHERE style_id = 'trap' AND sub_style_id = 'tarp'`,
  );
  const migrations = [
    `ALTER TABLE style_midi_references ADD COLUMN loop_type ENUM('hook_melody','arp_loop','chord_melody','unknown') NOT NULL DEFAULT 'unknown' AFTER enabled`,
    `ALTER TABLE style_midi_references ADD COLUMN layout ENUM('single_line','arp_with_topline','integrated_chord_melody') NOT NULL DEFAULT 'single_line' AFTER loop_type`,
    `ALTER TABLE style_midi_references ADD COLUMN rating TINYINT NOT NULL DEFAULT 4 AFTER layout`,
    `ALTER TABLE style_midi_references ADD COLUMN approved TINYINT(1) NOT NULL DEFAULT 1 AFTER rating`,
    `ALTER TABLE style_midi_references ADD COLUMN tags JSON NULL AFTER approved`,
    `ALTER TABLE style_midi_references ADD COLUMN notes TEXT NULL AFTER tags`,
  ];
  for (const sql of migrations) {
    try { await getPool().query(sql); } catch { /* column already exists */ }
  }
  await getPool().query(
    `UPDATE style_midi_references
     SET layout = JSON_UNQUOTE(JSON_EXTRACT(analysis_json, '$.layout'))
     WHERE JSON_UNQUOTE(JSON_EXTRACT(analysis_json, '$.layout')) IN ('single_line','arp_with_topline','integrated_chord_melody')`,
  );
  await getPool().query(
    `UPDATE style_midi_references
     SET loop_type = CASE layout
       WHEN 'single_line' THEN 'hook_melody'
       WHEN 'arp_with_topline' THEN 'arp_loop'
       WHEN 'integrated_chord_melody' THEN 'chord_melody'
       ELSE 'unknown'
     END
     WHERE loop_type = 'unknown'`,
  );
}

function rowToReference(row: any): MidiReference {
  const parseJson = (value: unknown, fallback: any) => {
    if (Array.isArray(value) || (value && typeof value === 'object')) return value;
    if (typeof value !== 'string' || !value.trim()) return fallback;
    try { return JSON.parse(value); } catch { return fallback; }
  };
  const analysisJson = parseJson(row.analysis_json, {});
  const layout = (row.layout || analysisJson.layout || 'single_line') as ReferenceLayout;
  const loopType = (row.loop_type || analysisJson.loopType || loopTypeFromLayout(layout)) as ReferenceLoopType;
  return {
    id: row.id,
    styleId: row.style_id,
    subStyleId: row.sub_style_id,
    title: row.title,
    originalFileName: row.original_file_name,
    filePath: row.file_path,
    key: row.key,
    bpm: Number(row.bpm),
    bars: Number(row.bars),
    quality: row.quality,
    enabled: row.enabled === 1 || row.enabled === true,
    loopType,
    layout,
    rating: Number(row.rating ?? 4),
    approved: row.approved === undefined || row.approved === null ? true : (row.approved === 1 || row.approved === true),
    tags: parseJson(row.tags, []),
    notes: row.notes || '',
    patternCard: row.pattern_card,
    melodyDsl: parseJson(row.melody_dsl, []),
    analysisJson,
    warnings: parseJson(row.warnings, []),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export async function listMidiReferences(styleId?: string, subStyleId?: string): Promise<MidiReference[]> {
  await ensureMidiReferencesTable();
  const where: string[] = [];
  const params: unknown[] = [];
  if (styleId) { where.push('style_id = ?'); params.push(styleId); }
  if (subStyleId) { where.push('sub_style_id = ?'); params.push(subStyleId); }
  const [rows] = await getPool().query(
    `SELECT * FROM style_midi_references ${where.length ? `WHERE ${where.join(' AND ')}` : ''} ORDER BY created_at DESC`,
    params,
  ) as any;
  return rows.map(rowToReference);
}

export async function findCuratedMidiReferences(input: {
  styleId: string;
  subStyleId: string;
  bpm: number;
  bars: number;
  targetLayout?: ReferenceLayout;
  limit?: number;
}): Promise<MidiReference[]> {
  await ensureMidiReferencesTable();
  const targetLoopType = input.targetLayout ? loopTypeFromLayout(input.targetLayout) : undefined;
  const [rows] = await getPool().query(
    `SELECT * FROM style_midi_references
     WHERE style_id = ? AND sub_style_id = ? AND enabled = 1 AND quality = 'curated'
       AND approved = 1 AND rating >= 4
     ORDER BY
       CASE WHEN ? IS NOT NULL AND (layout = ? OR loop_type = ?) THEN 0 ELSE 1 END ASC,
       RAND()
     LIMIT ?`,
    [input.styleId, input.subStyleId, input.targetLayout || null, input.targetLayout || '', targetLoopType || '', input.limit || 3],
  ) as any;
  return rows.map(rowToReference);
}

export async function createMidiReference(input: {
  absoluteFilePath: string;
  publicFilePath: string;
  originalFileName: string;
  styleId: string;
  subStyleId: string;
  title?: string;
  key?: string;
  bpm?: number;
  bars?: number;
  quality?: MidiReferenceQuality;
  enabled?: boolean;
}): Promise<MidiReference> {
  await ensureMidiReferencesTable();
  const id = `ref_${uuidv4().slice(0, 12)}`;
  const { analysis, patternCard, melodyDsl } = await analyzeMidiReference(input.absoluteFilePath, input);
  const title = input.title?.trim() || path.basename(input.originalFileName, path.extname(input.originalFileName));
  await getPool().query(
    `INSERT INTO style_midi_references
     (id, style_id, sub_style_id, title, original_file_name, file_path, \`key\`, bpm, bars, quality, enabled, loop_type, layout, rating, approved, tags, pattern_card, melody_dsl, analysis_json, warnings)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      id,
      input.styleId,
      input.subStyleId,
      title,
      input.originalFileName,
      input.publicFilePath,
      analysis.key,
      analysis.bpm,
      analysis.bars,
      input.quality || 'curated',
      input.enabled === false ? 0 : 1,
      analysis.loopType,
      analysis.layout,
      4,
      1,
      JSON.stringify([]),
      patternCard,
      JSON.stringify(melodyDsl),
      JSON.stringify(analysis),
      JSON.stringify(analysis.warnings),
    ],
  );
  const [rows] = await getPool().query('SELECT * FROM style_midi_references WHERE id = ?', [id]) as any;
  return rowToReference(rows[0]);
}

export async function updateMidiReference(id: string, patch: {
  enabled?: boolean;
  title?: string;
  quality?: MidiReferenceQuality;
  loopType?: ReferenceLoopType;
  layout?: ReferenceLayout;
  rating?: number;
  approved?: boolean;
  tags?: string[];
  notes?: string;
}): Promise<MidiReference | null> {
  await ensureMidiReferencesTable();
  const fields: string[] = [];
  const values: unknown[] = [];
  if (patch.enabled !== undefined) { fields.push('enabled = ?'); values.push(patch.enabled ? 1 : 0); }
  if (patch.title !== undefined) { fields.push('title = ?'); values.push(patch.title); }
  if (patch.quality !== undefined) { fields.push('quality = ?'); values.push(patch.quality); }
  if (patch.loopType !== undefined) { fields.push('loop_type = ?'); values.push(patch.loopType); }
  if (patch.layout !== undefined) { fields.push('layout = ?'); values.push(patch.layout); }
  if (patch.rating !== undefined) { fields.push('rating = ?'); values.push(clamp(Math.round(Number(patch.rating)), 1, 5)); }
  if (patch.approved !== undefined) { fields.push('approved = ?'); values.push(patch.approved ? 1 : 0); }
  if (patch.tags !== undefined) { fields.push('tags = ?'); values.push(JSON.stringify(patch.tags.filter(tag => typeof tag === 'string').slice(0, 12))); }
  if (patch.notes !== undefined) { fields.push('notes = ?'); values.push(patch.notes); }
  if (fields.length > 0) {
    await getPool().query(`UPDATE style_midi_references SET ${fields.join(', ')} WHERE id = ?`, [...values, id]);
  }
  const [rows] = await getPool().query('SELECT * FROM style_midi_references WHERE id = ?', [id]) as any;
  return rows[0] ? rowToReference(rows[0]) : null;
}

export async function deleteMidiReference(id: string, uploadRoot: string): Promise<boolean> {
  await ensureMidiReferencesTable();
  const [rows] = await getPool().query('SELECT file_path FROM style_midi_references WHERE id = ?', [id]) as any;
  if (!rows[0]) return false;
  const filePath = path.join(uploadRoot, path.basename(rows[0].file_path));
  try { fs.unlinkSync(filePath); } catch { /* file may already be gone */ }
  await getPool().query('DELETE FROM style_midi_references WHERE id = ?', [id]);
  return true;
}

export function formatReferencesForPrompt(references: MidiReference[]): string {
  return references.map((ref, index) => {
    const patternCard = Array.isArray(ref.analysisJson?.notes) && ref.analysisJson.notes.length > 0
      ? buildPatternCard({
        styleId: ref.styleId,
        subStyleId: ref.subStyleId,
        key: ref.key,
        bpm: ref.bpm,
        bars: ref.bars,
        chords: ref.analysisJson.chords || [],
        notes: ref.analysisJson.notes,
      })
      : ref.patternCard;
    return [
      `REFERENCE ${index + 1}:`,
      `TITLE: ${ref.title}`,
      'PATTERN CARD:',
      patternCard,
      'NOTE DSL:',
      ...ref.melodyDsl.slice(0, 40),
    ].join('\n');
  }).join('\n\n');
}
