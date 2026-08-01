import type { ChordEntry, CompositionPlan, CompositionTrack, GMInstrumentPool, GMInstrumentPoolItem, NoteEvent } from '../types/composition';
import type { MidiIdea, MidiIdeaGenerateRequest, MidiIdeaLoopType } from '../types/midi-ideas';
import type { AIUsage, IAIProvider, PromptPayload } from './ai';
import { mkdirSync, writeFileSync } from 'fs';
import { join } from 'path';
import dayjs from 'dayjs';
import { getStyleById, styleRowToPreset } from '../db/repositories';
import { GM_MELODIC } from '../data/gm-instruments';
import { STYLE_GM_INSTRUMENT_POOLS, STYLE_GM_POOL_ALIASES } from '../data/style-gm-instrument-pools';
import { config } from '../config';
import { findCuratedMidiReferences, formatReferencesForPrompt, type ReferenceLayout } from './midi-reference.service';
import { mergeUsage } from './ai/usage-cost';
import { normalizeCompositionVelocity, normalizeNoteVelocity } from './velocity-normalizer.service';
import {
  applyCreativeIntentToInstrumentPool,
  buildCreativeIntentPrompt,
  isCreativeInstrumentExcluded,
  resolveFallbackInstrumentChoice,
  resolvePreferredInstrumentChoice,
} from './creative-intent.service';

type ScaleName = 'natural_minor' | 'harmonic_minor' | 'minor_pentatonic' | 'blues_minor';
type IdeaLayout = 'integrated' | 'melody_with_context' | 'single_line' | 'arp_with_topline' | 'integrated_chord_melody';
type IdeaLoopType = Exclude<MidiIdeaLoopType, 'mixed_batch'>;

interface CompactMelodyNote {
  degree: string;
  beat: number;
  duration: number;
  octave?: number;
  velocity?: number;
  role?: string;
}

interface CompactMelodyBar {
  bar: number;
  notes: CompactMelodyNote[];
}

interface CompactChord {
  bar: number;
  degree: string;
  beats?: number;
}

interface CompactIdea {
  id?: string;
  title?: string;
  description?: string;
  key?: string;
  scale?: ScaleName;
  mode?: string;
  bpm?: number;
  bars?: number;
  loopType?: IdeaLoopType;
  layout?: IdeaLayout;
  voicingStyle?: string;
  productionNotes?: string;
  dawTips?: string[];
  vstSuggestions?: string[];
  instrumentChoice?: string;
  instrument?: { program?: number; programName?: string; role?: string; family?: string };
  primaryInstrument?: { program?: number; programName?: string; role?: string; family?: string };
  contextInstrument?: { program?: number; programName?: string; role?: string; family?: string };
  moodTags?: string[];
  chords?: CompactChord[];
  melody?: CompactMelodyBar[];
}

interface IdeaPromptContext {
  primary: GMInstrumentPoolItem[];
  harmony: GMInstrumentPoolItem[];
  texture: GMInstrumentPoolItem[];
}

interface TargetAssignment {
  index: number;
  label: string;
  loopType: IdeaLoopType;
  layout: ReferenceLayout;
  candidates: GMInstrumentPoolItem[];
}

const NOTE_PC: Record<string, number> = {
  C: 0, 'C#': 1, Db: 1, D: 2, 'D#': 3, Eb: 3, E: 4, F: 5,
  'F#': 6, Gb: 6, G: 7, 'G#': 8, Ab: 8, A: 9, 'A#': 10, Bb: 10, B: 11,
};

const DEGREE_PC: Record<string, number> = {
  '1': 0,
  b2: 1,
  '2': 2,
  b3: 3,
  '3': 4,
  '4': 5,
  b5: 6,
  '5': 7,
  '#5': 8,
  b6: 8,
  '6': 9,
  b7: 10,
  '7': 11,
};

const SCALE_DEGREES: Record<ScaleName, string[]> = {
  natural_minor: ['1', '2', 'b3', '4', '5', 'b6', 'b7'],
  harmonic_minor: ['1', '2', 'b3', '4', '5', 'b6', '7'],
  minor_pentatonic: ['1', 'b3', '4', '5', 'b7'],
  blues_minor: ['1', 'b3', '4', 'b5', '5', 'b7'],
};

const ROMAN_TO_DEGREE: Record<string, string> = {
  i: '1',
  I: '1',
  ii: '2',
  II: '2',
  bII: 'b2',
  bIII: 'b3',
  III: 'b3',
  iv: '4',
  IV: '4',
  v: '5',
  V: '5',
  VI: 'b6',
  bVI: 'b6',
  VII: 'b7',
  bVII: 'b7',
};

const DEFAULT_CHORDS: CompactChord[] = [
  { bar: 1, degree: 'i' },
  { bar: 2, degree: 'VI' },
  { bar: 3, degree: 'III' },
  { bar: 4, degree: 'VII' },
];

const DEFAULT_GM_POOL: GMInstrumentPool = {
  primary: [
    { program: 0, programName: GM_MELODIC[0], family: 'piano', weight: 60, hint: 'complete piano loop or top-line motif' },
    { program: 5, programName: GM_MELODIC[5], family: 'keys', weight: 70, hint: 'Rhodes chords with melody on top' },
    { program: 14, programName: GM_MELODIC[14], family: 'bell', weight: 75, hint: 'dark bell hook' },
    { program: 24, programName: GM_MELODIC[24], family: 'guitar', weight: 55, hint: 'nylon guitar arpeggio or melodic phrase' },
    { program: 81, programName: GM_MELODIC[81], family: 'lead', weight: 55, hint: 'sparse saw lead motif' },
    { program: 89, programName: GM_MELODIC[89], family: 'pad', weight: 45, hint: 'pad chords with upper melody movement' },
  ],
  harmony: [
    { program: 0, programName: GM_MELODIC[0], family: 'piano', weight: 65, hint: 'light chord support' },
    { program: 4, programName: GM_MELODIC[4], family: 'keys', weight: 55, hint: 'Wurlitzer chord bed' },
    { program: 5, programName: GM_MELODIC[5], family: 'keys', weight: 70, hint: 'Rhodes chord bed' },
    { program: 16, programName: GM_MELODIC[16], family: 'organ', weight: 35, hint: 'organ voicing or stabs' },
    { program: 88, programName: GM_MELODIC[88], family: 'pad', weight: 55, hint: 'soft atmospheric harmony' },
    { program: 89, programName: GM_MELODIC[89], family: 'pad', weight: 70, hint: 'warm pad support' },
  ],
  texture: [
    { program: 48, programName: GM_MELODIC[48], family: 'strings', weight: 40, hint: 'string texture' },
    { program: 52, programName: GM_MELODIC[52], family: 'choir', weight: 35, hint: 'choir pad color' },
    { program: 75, programName: GM_MELODIC[75], family: 'flute', weight: 35, hint: 'airy motif' },
    { program: 98, programName: GM_MELODIC[98], family: 'fx', weight: 45, hint: 'crystal accent' },
    { program: 99, programName: GM_MELODIC[99], family: 'fx', weight: 35, hint: 'atmospheric bed' },
  ],
};

const LOOP_TYPE_LABELS: Record<IdeaLoopType | 'mixed_batch', string> = {
  hook_melody: 'Melodic Hook',
  arp_loop: 'Arpeggiated Loop',
  chord_melody: 'Chord-Melody',
  mixed_batch: 'Auto Explore',
};

const LOOP_TYPE_LAYOUT: Record<IdeaLoopType, ReferenceLayout> = {
  hook_melody: 'single_line',
  arp_loop: 'arp_with_topline',
  chord_melody: 'integrated_chord_melody',
};

const LAYOUT_LOOP_TYPE: Record<ReferenceLayout, IdeaLoopType> = {
  single_line: 'hook_melody',
  arp_with_topline: 'arp_loop',
  integrated_chord_melody: 'chord_melody',
};

const LOOP_TYPE_FAMILIES: Record<IdeaLoopType, string[]> = {
  hook_melody: ['bell', 'flute', 'lead', 'pluck', 'mallet', 'keys'],
  arp_loop: ['guitar', 'keys', 'piano', 'pluck', 'mallet', 'rhodes'],
  chord_melody: ['piano', 'keys', 'guitar', 'pad', 'strings', 'rhodes'],
};

const FAMILY_LOOP_BIAS: Record<string, IdeaLoopType[]> = {
  guitar: ['arp_loop', 'chord_melody', 'hook_melody'],
  piano: ['chord_melody', 'arp_loop', 'hook_melody'],
  keys: ['chord_melody', 'arp_loop', 'hook_melody'],
  organ: ['chord_melody', 'arp_loop'],
  pad: ['chord_melody', 'hook_melody'],
  strings: ['chord_melody', 'hook_melody'],
  choir: ['chord_melody', 'hook_melody'],
  bell: ['hook_melody', 'arp_loop'],
  flute: ['hook_melody', 'arp_loop'],
  lead: ['hook_melody', 'arp_loop'],
  brass: ['hook_melody', 'chord_melody'],
  reed: ['hook_melody', 'arp_loop'],
  fx: ['hook_melody', 'chord_melody'],
};

function familyKey(family: unknown): string {
  return typeof family === 'string' ? family.trim().toLowerCase() : '';
}

function topPrimaryFamilies(pool?: GMInstrumentPool, limit = 3): string[] {
  if (!pool) return [];
  const totals = new Map<string, number>();
  for (const item of pool.primary.filter(item => item.enabled !== false)) {
    const family = familyKey(item.family);
    if (!family) continue;
    totals.set(family, (totals.get(family) || 0) + Math.max(1, item.weight || 1));
  }
  return [...totals.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([family]) => family);
}

function styleLoopCycle(pool: GMInstrumentPool | undefined, count: number): IdeaLoopType[] {
  const families = topPrimaryFamilies(pool, 4);
  const cycle: IdeaLoopType[] = [];
  for (const family of families) {
    const biased = FAMILY_LOOP_BIAS[family] || ['hook_melody', 'arp_loop', 'chord_melody'];
    for (const loopType of biased) {
      if (cycle.length >= count) break;
      cycle.push(loopType);
    }
    if (cycle.length >= count) break;
  }
  const fallback: IdeaLoopType[] = ['hook_melody', 'arp_loop', 'chord_melody'];
  while (cycle.length < count) cycle.push(fallback[cycle.length % fallback.length]);
  return cycle.slice(0, count);
}

function gm(program: number, family: string, weight: number, hint: string): GMInstrumentPoolItem {
  return { program, programName: GM_MELODIC[program] || `GM ${program}`, family, weight, hint, enabled: true };
}

function fallbackPoolForStyle(parentStyle?: string, subStyle?: string): GMInstrumentPool {
  if (subStyle) {
    const sourceId = STYLE_GM_POOL_ALIASES[subStyle] || subStyle;
    const presetPool = STYLE_GM_INSTRUMENT_POOLS[sourceId];
    if (presetPool) return presetPool;
  }

  const styleText = `${parentStyle || ''} ${subStyle || ''}`.toLowerCase();
  if (styleText.includes('boom-bap') || styleText.includes('east-coast')) {
    return {
      primary: [gm(5, 'keys', 85, 'Rhodes loop with top notes'), gm(0, 'piano', 75, 'dusty piano loop'), gm(11, 'keys', 60, 'vibraphone motif'), gm(16, 'organ', 55, 'organ stabs'), gm(26, 'guitar', 50, 'jazz guitar phrase'), gm(56, 'brass', 45, 'short horn stab')],
      harmony: [gm(5, 'keys', 80, 'Rhodes chord bed'), gm(0, 'piano', 70, 'piano chord support'), gm(16, 'organ', 55, 'organ voicing'), gm(48, 'strings', 45, 'string support'), gm(61, 'brass', 35, 'brass color')],
      texture: [gm(49, 'strings', 45, 'slow strings'), gm(73, 'flute', 35, 'flute color'), gm(98, 'fx', 25, 'light sparkle')],
    };
  }
  if (styleText.includes('cloud') || styleText.includes('melodic') || styleText.includes('emo')) {
    return {
      primary: [gm(5, 'keys', 85, 'soft Rhodes melody and chords'), gm(89, 'pad', 80, 'warm pad chord melody'), gm(88, 'pad', 65, 'airy pad loop'), gm(24, 'guitar', 70, 'nylon guitar arpeggio'), gm(75, 'flute', 45, 'airy topline'), gm(10, 'bell', 45, 'music box hook')],
      harmony: [gm(89, 'pad', 85, 'warm cloud bed'), gm(5, 'keys', 75, 'Rhodes harmony'), gm(0, 'piano', 55, 'soft piano chords'), gm(52, 'choir', 45, 'vocal pad harmony'), gm(94, 'pad', 50, 'halo pad support')],
      texture: [gm(98, 'fx', 65, 'crystal accent'), gm(99, 'fx', 55, 'atmospheric wash'), gm(76, 'flute', 35, 'breathy color')],
    };
  }
  if (styleText.includes('trap') || styleText.includes('type-beat')) {
    return {
      primary: [gm(14, 'bell', 90, 'dark bell hook'), gm(9, 'bell', 70, 'glock hook'), gm(81, 'lead', 70, 'saw lead stab'), gm(80, 'lead', 55, 'square lead motif'), gm(24, 'guitar', 55, 'minor guitar loop'), gm(89, 'pad', 45, 'dark pad chord melody')],
      harmony: [gm(89, 'pad', 75, 'warm dark pad'), gm(92, 'pad', 70, 'bowed glass pad'), gm(4, 'keys', 55, 'gritty Wurlitzer'), gm(5, 'keys', 55, 'Rhodes chord bed'), gm(52, 'choir', 40, 'choir support')],
      texture: [gm(98, 'fx', 65, 'crystal accent'), gm(99, 'fx', 45, 'dark atmosphere'), gm(48, 'strings', 35, 'string tension')],
    };
  }
  return DEFAULT_GM_POOL;
}

function extractJsonObject(text: string): string | null {
  let source = text.trim();
  const fenceMatch = source.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
  if (fenceMatch) {
    source = fenceMatch[1].trim();
  } else if (source.startsWith('```')) {
    const firstNewline = source.indexOf('\n');
    source = firstNewline >= 0 ? source.slice(firstNewline + 1).trim() : source.replace(/^```[a-z]*/i, '').trim();
  }

  const firstBrace = source.indexOf('{');
  if (firstBrace === -1) return null;
  let depth = 0;
  let inString = false;
  let escaped = false;

  for (let i = firstBrace; i < source.length; i++) {
    const ch = source[i];
    if (escaped) {
      escaped = false;
      continue;
    }
    if (ch === '\\' && inString) {
      escaped = true;
      continue;
    }
    if (ch === '"') {
      inString = !inString;
      continue;
    }
    if (inString) continue;
    if (ch === '{') depth++;
    if (ch === '}') {
      depth--;
      if (depth === 0) return source.slice(firstBrace, i + 1);
    }
  }
  return null;
}

function safeNumber(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

function normalizePoolItem(raw: unknown): GMInstrumentPoolItem | null {
  if (!raw || typeof raw !== 'object') return null;
  const item = raw as Partial<GMInstrumentPoolItem>;
  const program = Math.max(0, Math.min(127, Math.round(safeNumber(item.program, NaN))));
  if (!Number.isFinite(program) || !GM_MELODIC[program]) return null;
  return {
    program,
    programName: typeof item.programName === 'string' && item.programName.trim() ? item.programName : GM_MELODIC[program],
    family: typeof item.family === 'string' && item.family.trim() ? item.family : 'melodic',
    weight: Math.max(1, Math.min(100, Math.round(safeNumber(item.weight, 50)))),
    enabled: item.enabled !== false,
    hint: typeof item.hint === 'string' ? item.hint : '',
  };
}

function normalizePool(pool: unknown, fallback: GMInstrumentPool = DEFAULT_GM_POOL): GMInstrumentPool {
  const source = pool && typeof pool === 'object' ? pool as Partial<GMInstrumentPool> : {};
  const normalizeList = (list: unknown, fallback: GMInstrumentPoolItem[]) => {
    const parsed = Array.isArray(list) ? list.map(normalizePoolItem).filter((item): item is GMInstrumentPoolItem => Boolean(item && item.enabled !== false)) : [];
    return parsed.length > 0 ? parsed : fallback;
  };
  return {
    primary: normalizeList(source.primary, fallback.primary),
    harmony: normalizeList(source.harmony, fallback.harmony),
    texture: normalizeList(source.texture, fallback.texture),
  };
}

function weightedSample(items: GMInstrumentPoolItem[], count: number, seed: string): GMInstrumentPoolItem[] {
  const source = [...items];
  const result: GMInstrumentPoolItem[] = [];
  let state = [...seed].reduce((sum, ch) => sum + ch.charCodeAt(0), Date.now() % 9973);
  const nextRand = () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 0xffffffff;
  };
  while (source.length > 0 && result.length < count) {
    const total = source.reduce((sum, item) => sum + Math.max(1, item.weight), 0);
    let pick = nextRand() * total;
    const index = source.findIndex(item => {
      pick -= Math.max(1, item.weight);
      return pick <= 0;
    });
    result.push(...source.splice(Math.max(0, index), 1));
  }
  return result;
}

async function buildIdeaPromptContext(req: MidiIdeaGenerateRequest): Promise<IdeaPromptContext> {
  let pool = DEFAULT_GM_POOL;
  try {
    const row = await getStyleById(req.subStyle);
    if (row) {
      const preset = styleRowToPreset(row);
      pool = normalizePool(preset.gmInstrumentPool, fallbackPoolForStyle(row.parent_style, req.subStyle));
    } else {
      pool = fallbackPoolForStyle(undefined, req.subStyle);
    }
  } catch {
    pool = fallbackPoolForStyle(undefined, req.subStyle);
  }
  // 在抽样与候选分配前执行，排除项不会再进入 LLM 候选池，偏好项会提高权重。
  pool = applyCreativeIntentToInstrumentPool(pool, req.creativeIntent, DEFAULT_GM_POOL);
  const seed = `${req.subStyle}:${req.key || ''}:${req.bpm}:${Date.now()}`;
  return {
    primary: weightedSample(pool.primary, 10, `${seed}:primary`),
    harmony: weightedSample(pool.harmony, 7, `${seed}:harmony`),
    texture: weightedSample(pool.texture, 5, `${seed}:texture`),
  };
}

function formatInstrumentCandidates(label: string, items: GMInstrumentPoolItem[]): string {
  return [
    `${label}:`,
    ...items.map(item => `- ${item.program} ${item.programName} | family=${item.family} | weight=${item.weight}${item.hint ? ` | ${item.hint}` : ''}`),
  ].join('\n');
}

function normalizeLoopType(loopType: unknown): MidiIdeaLoopType {
  return loopType === 'hook_melody'
    || loopType === 'arp_loop'
    || loopType === 'chord_melody'
    || loopType === 'mixed_batch'
    ? loopType
    : 'mixed_batch';
}

function loopTypeFromLayoutValue(layout: unknown): IdeaLoopType {
  if (layout === 'single_line') return 'hook_melody';
  if (layout === 'arp_with_topline') return 'arp_loop';
  if (layout === 'integrated_chord_melody' || layout === 'integrated') return 'chord_melody';
  return 'arp_loop';
}

function buildTargetAssignments(loopTypeInput: MidiIdeaLoopType | undefined, count: number, pool?: GMInstrumentPool): TargetAssignment[] {
  const loopType = normalizeLoopType(loopTypeInput);
  const concrete: IdeaLoopType[] = loopType === 'mixed_batch'
    ? styleLoopCycle(pool, count)
    : Array.from({ length: count }, () => loopType as IdeaLoopType);

  const usedFamilies = new Map<string, number>();
  const usedPrograms = new Set<number>();
  return concrete.map((targetLoopType, index) => {
    const candidates = pool ? selectInstrumentCandidatesForLoopType(pool, targetLoopType, usedFamilies, usedPrograms) : [];
    for (const candidate of candidates.slice(0, 1)) {
      if (candidate.family) usedFamilies.set(candidate.family.toLowerCase(), (usedFamilies.get(candidate.family.toLowerCase()) || 0) + 1);
      usedPrograms.add(candidate.program);
    }
    return {
      index,
      label: String.fromCharCode(65 + index),
      loopType: targetLoopType,
      layout: LOOP_TYPE_LAYOUT[targetLoopType],
      candidates,
    };
  });
}

function selectInstrumentCandidatesForLoopType(
  pool: GMInstrumentPool,
  loopType: IdeaLoopType,
  usedFamilies = new Map<string, number>(),
  usedPrograms = new Set<number>(),
): GMInstrumentPoolItem[] {
  const preferred = new Set(LOOP_TYPE_FAMILIES[loopType]);
  const source = [
    ...pool.primary.map(item => ({ item, sourceWeight: 22 })),
    ...pool.harmony.map(item => ({ item, sourceWeight: loopType === 'hook_melody' ? 0 : 10 })),
    ...pool.texture.map(item => ({ item, sourceWeight: loopType === 'hook_melody' ? 8 : 2 })),
  ]
    .filter(entry => entry.item.enabled !== false)
    .map(({ item, sourceWeight }) => {
      const family = familyKey(item.family);
      const name = `${item.programName} ${item.hint || ''}`.toLowerCase();
      const matchesPreferred = preferred.has(family)
        || (preferred.has('rhodes') && name.includes('rhodes'))
        || (preferred.has('mallet') && /marimba|vibra|glock|celesta|music box/.test(name))
        || (preferred.has('pluck') && /pluck|muted|guitar/.test(name));
      const familyPenalty = (usedFamilies.get(family) || 0) * 4;
      const programPenalty = usedPrograms.has(item.program) ? 14 : 0;
      return {
        item,
        score: Math.max(1, item.weight * 1.5 + sourceWeight + (matchesPreferred ? 10 : 0) - familyPenalty - programPenalty),
      };
    })
    .sort((a, b) => b.score - a.score || a.item.program - b.item.program);
  const unique = new Map<number, GMInstrumentPoolItem>();
  for (const entry of source) {
    if (!unique.has(entry.item.program)) unique.set(entry.item.program, entry.item);
  }
  return [...unique.values()].slice(0, 8);
}

function formatTargetAssignments(assignments: TargetAssignment[]): string {
  return assignments.map(assignment => [
    `Idea ${assignment.label}:`,
    `- targetLoopType: ${assignment.loopType}`,
    `- targetLayout: ${assignment.layout}`,
    `- instrumentCandidates:`,
    ...assignment.candidates.map(item => `  - ${item.program} ${item.programName} | family=${item.family} | weight=${item.weight}${item.hint ? ` | ${item.hint}` : ''}`),
  ].join('\n')).join('\n\n');
}

function saveAiPromptDebug(req: MidiIdeaGenerateRequest, prompt: PromptPayload, mode: 'standard' | 'reference'): void {
  if (!config.debugSavePrompts) return;
  try {
    const promptDir = join(__dirname, '../../../debug/prompts');
    mkdirSync(promptDir, { recursive: true });
    const ts = dayjs().format('MM-DD_HH-mm-ss_SSS');
    const fileName = `midi-ideas_${mode}_${req.subStyle}_${(req.key || 'no-key').replace(/\s+/g, '-')}_${req.bpm}bpm_${ts}.txt`;
    const content = [
      '='.repeat(60),
      'MIDI Ideas Prompt',
      `Mode: ${mode}`,
      `Style: ${req.style} > ${req.subStyle}`,
      `Key: ${req.key || '-'}`,
      `BPM: ${req.bpm}`,
      `Bars: ${req.bars}`,
      `Count: ${req.count || '-'}`,
      `Loop Type: ${normalizeLoopType(req.loopType)}`,
      `Model ID: ${req.modelId}`,
      `Max Tokens: ${prompt.maxTokens}`,
      `Temperature: ${prompt.temperature}`,
      '='.repeat(60),
      '',
      '--- SYSTEM PROMPT ---',
      '',
      prompt.systemPrompt,
      '',
      '--- USER PROMPT ---',
      '',
      prompt.userPrompt,
    ].join('\n');
    writeFileSync(join(promptDir, fileName), content, 'utf-8');
    console.log(`[MidiIdeas] Prompt saved: debug/prompts/${fileName}`);
  } catch (error) {
    console.error('[MidiIdeas] Failed to save debug prompt:', error);
  }
}

function parseRootPc(key: string): number {
  const token = key.trim().split(/\s+/)[0] || 'C';
  return NOTE_PC[token] ?? 0;
}

function pc(value: number): number {
  return ((value % 12) + 12) % 12;
}

function degreePc(degree: string): number | null {
  return DEGREE_PC[degree] ?? null;
}

function nearestDegree(input: string, scale: ScaleName): string {
  if (SCALE_DEGREES[scale].includes(input)) return input;
  const inputPc = degreePc(input);
  if (inputPc === null) return SCALE_DEGREES[scale][0];
  return SCALE_DEGREES[scale]
    .map(degree => ({ degree, distance: Math.min(Math.abs((degreePc(degree) || 0) - inputPc), 12 - Math.abs((degreePc(degree) || 0) - inputPc)) }))
    .sort((a, b) => a.distance - b.distance)[0].degree;
}

function degreeToMidi(rootPc: number, degree: string, octave: number): number {
  return 12 * (octave + 1) + pc(rootPc + (degreePc(degree) ?? 0));
}

function romanRootDegree(roman: string): string {
  const cleaned = roman.replace(/maj|min|m|dim|aug|sus|add|[0-9]/gi, '');
  return ROMAN_TO_DEGREE[cleaned] || ROMAN_TO_DEGREE[roman] || '1';
}

function chordDisplay(rootPc: number, roman: string): string {
  const names = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
  const rootDegree = romanRootDegree(roman);
  const chordRoot = pc(rootPc + (degreePc(rootDegree) ?? 0));
  const isMinor = /^[iv]+/.test(roman.replace(/^b/, ''));
  const hasSeven = /7/.test(roman);
  return `${names[chordRoot]}${isMinor ? 'm' : ''}${hasSeven ? '7' : ''}`;
}

function chordToneDegrees(roman: string): string[] {
  const root = romanRootDegree(roman);
  const rootPc = degreePc(root) ?? 0;
  const isMinor = /^[iv]+/.test(roman.replace(/^b/, ''));
  const third = pc(rootPc + (isMinor ? 3 : 4));
  const fifth = pc(rootPc + 7);
  const seven = /7/.test(roman) ? [pc(rootPc + 10)] : [];
  return [rootPc, third, fifth, ...seven]
    .map(chordPc => Object.entries(DEGREE_PC).find(([, value]) => value === chordPc)?.[0] || root);
}

function currentChord(chords: CompactChord[], bar: number): CompactChord {
  const sorted = [...chords].sort((a, b) => a.bar - b.bar);
  return [...sorted].reverse().find(chord => chord.bar <= bar) || sorted[0] || DEFAULT_CHORDS[0];
}

function normalizeCompactChords(raw: unknown, bars: number): CompactChord[] {
  const input = Array.isArray(raw) ? raw : DEFAULT_CHORDS;
  const valid = input
    .map((chord: any, index): CompactChord => ({
      bar: Math.max(1, Math.min(bars, Math.round(safeNumber(chord?.bar, index + 1)))),
      degree: typeof chord?.degree === 'string' ? chord.degree : DEFAULT_CHORDS[index % DEFAULT_CHORDS.length].degree,
      beats: Math.max(1, Math.min(4, safeNumber(chord?.beats, 4))),
    }))
    .filter(chord => chord.bar <= bars);

  if (!valid.some(chord => chord.bar === 1)) valid.unshift({ ...DEFAULT_CHORDS[0], bar: 1 });
  return valid.length > 0 ? valid : DEFAULT_CHORDS.slice(0, Math.min(4, bars));
}

function cloneBar(notes: CompactMelodyNote[], targetBar: number, variation: number): CompactMelodyBar {
  return {
    bar: targetBar,
    notes: notes.map((note, index) => ({
      ...note,
      degree: variation === 3 && index === notes.length - 1 ? nearestDegree('5', 'natural_minor') : note.degree,
      velocity: Math.max(50, Math.min(105, Math.round((note.velocity ?? 82) - (variation % 2) * 5))),
    })),
  };
}

function normalizeCompactMelody(raw: unknown, bars: number): CompactMelodyBar[] {
  const input = Array.isArray(raw) ? raw : [];
  const byBar = new Map<number, CompactMelodyNote[]>();

  for (const rawBar of input) {
    const bar = Math.max(1, Math.min(bars, Math.round(safeNumber((rawBar as any)?.bar, byBar.size + 1))));
    const notes: unknown[] = Array.isArray((rawBar as any)?.notes) ? (rawBar as any).notes : [];
    const normalized = notes
      .map((note: any): CompactMelodyNote | null => {
        const beat = safeNumber(note?.beat, NaN);
        const duration = safeNumber(note?.duration, NaN);
        const degree = typeof note?.degree === 'string' ? note.degree : null;
        if (!degree || !Number.isFinite(beat) || !Number.isFinite(duration)) return null;
        if (beat < 0 || beat >= 4) return null;
        return {
          degree,
          beat: Math.round(beat * 4) / 4,
          duration: Math.max(0.25, Math.min(4 - beat, Math.round(duration * 4) / 4)),
          octave: Math.max(3, Math.min(6, Math.round(safeNumber(note?.octave, 5)))),
          velocity: Math.max(45, Math.min(110, Math.round(safeNumber(note?.velocity, 82)))),
        };
      })
      .filter((note: CompactMelodyNote | null): note is CompactMelodyNote => Boolean(note));
    if (normalized.length > 0) byBar.set(bar, normalized);
  }

  const sourceBars = [...byBar.entries()].sort((a, b) => a[0] - b[0]);
  const fallback = [
    { degree: '1', beat: 0, duration: 0.5, octave: 5, velocity: 84 },
    { degree: 'b3', beat: 1, duration: 0.5, octave: 5, velocity: 78 },
    { degree: '5', beat: 2.5, duration: 0.75, octave: 5, velocity: 86 },
  ];
  const seedBars = sourceBars.length > 0 ? sourceBars : [[1, fallback] as [number, CompactMelodyNote[]]];

  const result: CompactMelodyBar[] = [];
  for (let bar = 1; bar <= bars; bar++) {
    const exact = byBar.get(bar);
    if (exact) {
      result.push({ bar, notes: exact });
      continue;
    }
    const source = seedBars[(bar - 1) % seedBars.length][1];
    result.push(cloneBar(source, bar, (bar - 1) % 4));
  }
  return result;
}

function validateAndCompileMelody(
  compactBars: CompactMelodyBar[],
  chords: CompactChord[],
  scale: ScaleName,
  key: string,
): { notes: NoteEvent[]; penalties: number; notesInfo: string[] } {
  const rootPc = parseRootPc(key);
  let penalties = 0;
  const notesInfo: string[] = [];
  const output: NoteEvent[] = [];
  let lastMidi: number | null = null;
  let lastBeat: number | null = null;
  let repeatRun = 1;

  for (const bar of compactBars) {
    const chord = currentChord(chords, bar.bar);
    const chordDegrees = new Set(chordToneDegrees(chord.degree));
    let offScaleCount = 0;

    for (const rawNote of bar.notes) {
      const isStrongBeat = rawNote.beat === 0 || rawNote.beat === 2 || rawNote.beat % 1 === 0;
      const allowOutside = scale === 'blues_minor' && rawNote.degree === 'b5' && !isStrongBeat;
      let degree = rawNote.degree;

      if (!SCALE_DEGREES[scale].includes(degree) && !allowOutside) {
        degree = nearestDegree(degree, scale);
        penalties += 4;
        offScaleCount++;
      }

      if (isStrongBeat && !chordDegrees.has(degree)) {
        degree = [...chordDegrees].find(item => SCALE_DEGREES[scale].includes(item)) || romanRootDegree(chord.degree);
        penalties += 3;
      }

      const midiNote = degreeToMidi(rootPc, degree, rawNote.octave ?? 5);
      if (lastMidi !== null && Math.abs(midiNote - lastMidi) > 12) {
        penalties += 5;
      }
      const absoluteBeat = (bar.bar - 1) * 4 + rawNote.beat;
      if (lastMidi === midiNote && lastBeat !== null && absoluteBeat - lastBeat <= 1.25) {
        repeatRun++;
        if (repeatRun === 3) {
          penalties += 5;
          notesInfo.push(`bar ${bar.bar}: repeated same pitch 3 times in a row`);
        } else if (repeatRun > 3) {
          penalties += 8;
        }
      } else {
        repeatRun = 1;
      }
      lastMidi = midiNote;
      lastBeat = absoluteBeat;

      output.push({
        beat: absoluteBeat,
        duration: rawNote.duration,
        midiNote,
        velocity: rawNote.velocity ?? 82,
      });
    }

    if (offScaleCount > 1) {
      penalties += 8;
      notesInfo.push(`bar ${bar.bar}: too many repaired outside notes`);
    }
  }

  return {
    notes: output.sort((a, b) => a.beat - b.beat),
    penalties,
    notesInfo,
  };
}

function buildChordNotes(chords: CompactChord[], key: string, bars: number): NoteEvent[] {
  const rootPc = parseRootPc(key);
  const notes: NoteEvent[] = [];
  const rhythmTemplates = [
    [{ beat: 0, duration: 3.75, velocity: 52, tones: 4 }],
    [{ beat: 0, duration: 1.5, velocity: 50, tones: 3 }, { beat: 2.5, duration: 1.25, velocity: 56, tones: 4 }],
    [{ beat: 0, duration: 2, velocity: 50, tones: 3 }, { beat: 1.5, duration: 2.25, velocity: 54, tones: 2, topOnly: true }],
    [{ beat: 1, duration: 1.25, velocity: 54, tones: 4 }, { beat: 2.5, duration: 1.25, velocity: 52, tones: 3 }],
  ];

  for (let bar = 1; bar <= bars; bar++) {
    const chord = currentChord(chords, bar);
    const tones = chordToneDegrees(chord.degree);
    const template = rhythmTemplates[(bar - 1) % rhythmTemplates.length];
    for (const event of template) {
      const selectedTones = event.topOnly
        ? tones.slice(Math.max(0, tones.length - event.tones))
        : tones.slice(0, event.tones);
      for (const [toneIndex, degree] of selectedTones.entries()) {
        const octave = event.topOnly ? 4 : toneIndex >= 2 ? 4 : 3;
        notes.push({
          beat: (bar - 1) * 4 + event.beat,
          duration: Math.min(event.duration, 4 - event.beat),
          midiNote: degreeToMidi(rootPc, degree, octave),
          velocity: event.velocity,
        });
      }
    }
  }
  return notes;
}

function repeatedPitchPenalty(notes: NoteEvent[]): { penalty: number; info: string[] } {
  const sorted = [...notes].sort((a, b) => a.beat - b.beat || a.midiNote - b.midiNote);
  let penalty = 0;
  const info: string[] = [];
  let run = 1;
  let longestRun = 1;
  let closeRepeatCount = 0;

  for (let index = 1; index < sorted.length; index++) {
    const prev = sorted[index - 1];
    const current = sorted[index];
    const close = current.beat - prev.beat <= 1.25;
    if (current.midiNote === prev.midiNote && close) {
      run++;
      closeRepeatCount++;
      longestRun = Math.max(longestRun, run);
    } else {
      run = 1;
    }
  }

  if (longestRun >= 4) {
    penalty += (longestRun - 3) * 12;
    info.push(`long repeated-pitch run: ${longestRun}`);
  } else if (longestRun === 3) {
    penalty += 6;
    info.push('same pitch repeated 3 times');
  }

  const repeatRatio = closeRepeatCount / Math.max(1, sorted.length - 1);
  if (repeatRatio > 0.28 && sorted.length >= 8) {
    penalty += Math.round((repeatRatio - 0.28) * 80);
    info.push(`high close-repeat ratio: ${Math.round(repeatRatio * 100)}%`);
  }

  return { penalty, info };
}

function compactToIdea(raw: CompactIdea, index: number, req: MidiIdeaGenerateRequest): MidiIdea | null {
  const requestedBars = Math.max(1, Math.min(16, Math.round(req.bars)));
  const key = typeof raw.key === 'string' ? raw.key : (req.key || 'C minor');
  const scale: ScaleName = raw.scale && SCALE_DEGREES[raw.scale] ? raw.scale : 'natural_minor';
  const layout: IdeaLayout = raw.layout === 'integrated'
    || raw.layout === 'single_line'
    || raw.layout === 'melody_with_context'
    || raw.layout === 'arp_with_topline'
    || raw.layout === 'integrated_chord_melody'
    ? raw.layout
    : 'melody_with_context';
  const loopType: IdeaLoopType = raw.loopType === 'hook_melody' || raw.loopType === 'arp_loop' || raw.loopType === 'chord_melody'
    ? raw.loopType
    : loopTypeFromLayoutValue(layout);
  const chords = normalizeCompactChords(raw.chords, requestedBars);
  const melody = normalizeCompactMelody(raw.melody, requestedBars);
  const compiled = validateAndCompileMelody(melody, chords, scale, key);
  if (compiled.notes.length < Math.max(4, Math.ceil(requestedBars * 0.75))) return null;
  const primary = raw.primaryInstrument || raw.instrument || {};
  const context = raw.contextInstrument || {};
  const contextProgram = context && typeof context === 'object' && typeof context.program === 'number'
    ? Math.max(0, Math.min(127, Math.round(context.program)))
    : null;
  let primaryProgram = Math.max(0, Math.min(127, Math.round(safeNumber(primary.program, 14))));
  let primaryProgramName = typeof primary.programName === 'string'
    ? primary.programName
    : (GM_MELODIC[primaryProgram] || 'Tubular Bells');
  let primaryFamily = typeof primary.family === 'string' ? primary.family : '';
  let primaryRole = typeof primary.role === 'string' ? primary.role : '';
  const preferredChoice = resolvePreferredInstrumentChoice(req.creativeIntent, index);
  if (preferredChoice) {
    // 每个灵感的主乐器必须命中用户的优先取向，不能仅依赖模型自觉遵守 Prompt。
    primaryProgram = preferredChoice.program;
    primaryProgramName = preferredChoice.programName;
    primaryFamily = preferredChoice.family;
  } else if (isCreativeInstrumentExcluded({ programName: primaryProgramName, family: primaryFamily }, req.creativeIntent)) {
    const fallbackChoice = resolveFallbackInstrumentChoice(req.creativeIntent);
    primaryProgram = fallbackChoice.program;
    primaryProgramName = fallbackChoice.programName;
    primaryFamily = fallbackChoice.family;
  }

  const chordProgression: ChordEntry[] = Array.from({ length: requestedBars }, (_, barIndex) => {
    const chord = currentChord(chords, barIndex + 1);
    return {
      bar: barIndex + 1,
      chord: chordDisplay(parseRootPc(key), chord.degree),
      beats: chord.beats ?? 4,
    };
  });
  const primaryTrackType: CompositionTrack['type'] = layout === 'integrated' || layout === 'integrated_chord_melody'
    ? 'chords'
    : 'melody';
  const primaryVelocityTrack: Pick<CompositionTrack, 'name' | 'type' | 'role' | 'programName' | 'instrument'> = {
    name: primaryProgramName,
    type: primaryTrackType,
    role: primaryTrackType === 'chords' ? 'lead+harmony' : 'lead',
    programName: primaryProgramName,
    instrument: { name: primaryProgramName, program: primaryProgram, programName: primaryProgramName },
  };
  const contextVelocityTrack: Pick<CompositionTrack, 'name' | 'type' | 'role' | 'programName' | 'instrument'> = {
    name: 'Harmony Context',
    type: 'chords',
    role: 'chords',
    programName: contextProgram === null ? undefined : (typeof context.programName === 'string' ? context.programName : GM_MELODIC[contextProgram]),
  };
  const melodyNotes = compiled.notes.map((note, noteIndex) => ({
    ...note,
    velocity: normalizeNoteVelocity(primaryVelocityTrack, note, noteIndex),
  }));
  const rawChordNotes = buildChordNotes(chords, key, requestedBars);
  const chordNotes = rawChordNotes.map((note, noteIndex) => ({
    ...note,
    velocity: normalizeNoteVelocity(contextVelocityTrack, note, noteIndex),
  }));
  const idea: MidiIdea = {
    id: typeof raw.id === 'string' ? raw.id : `idea-${index + 1}`,
    title: cleanIdeaTitle(raw.title, primaryProgramName),
    description: typeof raw.description === 'string' ? raw.description : '',
    productionNotes: typeof raw.productionNotes === 'string' ? raw.productionNotes : '',
    dawTips: Array.isArray(raw.dawTips) ? raw.dawTips.filter((item): item is string => typeof item === 'string').slice(0, 4) : [],
    vstSuggestions: Array.isArray(raw.vstSuggestions) ? raw.vstSuggestions.filter((item): item is string => typeof item === 'string').slice(0, 4) : [],
    instrumentChoice: typeof raw.instrumentChoice === 'string' ? raw.instrumentChoice : '',
    type: 'melody',
    key,
    mode: raw.mode || scale,
    bpm: Math.max(40, Math.min(200, Math.round(safeNumber(raw.bpm, req.bpm)))),
    bars: requestedBars,
    loopType,
    layout,
    voicingStyle: typeof raw.voicingStyle === 'string' ? raw.voicingStyle : '',
    instrument: {
      program: primaryProgram,
      programName: primaryProgramName,
      family: primaryFamily,
      role: primaryRole,
    },
    contextInstrument: (layout === 'melody_with_context' || layout === 'integrated') && contextProgram !== null
      ? {
        program: contextProgram,
        programName: typeof context.programName === 'string' ? context.programName : (GM_MELODIC[contextProgram] || `GM ${contextProgram}`),
        family: typeof context.family === 'string' ? context.family : '',
        role: typeof context.role === 'string' ? context.role : 'harmony',
      }
      : undefined,
    moodTags: Array.isArray(raw.moodTags) ? raw.moodTags.filter((tag): tag is string => typeof tag === 'string').slice(0, 6) : [],
    chordProgression,
    melodyNotes,
    chordNotes,
  };

  const repeatPenalty = repeatedPitchPenalty(melodyNotes);
  const score = scoreIdea(idea) - compiled.penalties;
  idea.score = score;
  idea.scoreNotes = [
    ...(score >= 50 ? ['passed theory guard'] : ['weak theory score']),
    ...compiled.notesInfo,
    ...repeatPenalty.info,
  ];
  return idea;
}

function scoreIdea(idea: MidiIdea): number {
  let score = 0;
  const melody = idea.melodyNotes;
  const density = melody.length / Math.max(1, idea.bars);

  if (idea.bars >= 2 && melody.some(note => note.beat >= (idea.bars - 1) * 4)) score += 20;
  if (density >= 2 && density <= 6) score += 18;

  const pitches = melody.map(note => note.midiNote);
  const range = Math.max(...pitches) - Math.min(...pitches);
  if (range >= 5 && range <= 19) score += 16;
  if (range > 24) score -= 12;
  if (new Set(pitches).size >= 4) score += 10;

  for (let i = 1; i < melody.length; i++) {
    const leap = Math.abs(melody[i].midiNote - melody[i - 1].midiNote);
    if (leap <= 5) score += 1.5;
    if (leap > 12) score -= 5;
  }

  if (idea.chordProgression.length === idea.bars) score += 12;
  if ((idea.chordNotes?.length || 0) >= idea.bars * 3) score += 8;
  const repeat = repeatedPitchPenalty(melody);
  score -= repeat.penalty;
  return Math.round(score);
}

function parseIdeas(text: string, req: MidiIdeaGenerateRequest): MidiIdea[] {
  const jsonText = extractJsonObject(text);
  if (!jsonText) return [];
  const parsed = JSON.parse(jsonText);
  const rawIdeas: CompactIdea[] = Array.isArray(parsed?.ideas) ? parsed.ideas : [];
  return rawIdeas
    .map((idea: CompactIdea, index: number) => compactToIdea(idea, index, req))
    .filter((idea: MidiIdea | null): idea is MidiIdea => Boolean(idea))
    .sort((a: MidiIdea, b: MidiIdea) => (b.score || 0) - (a.score || 0));
}

function parseNoteDsl(noteDsl: unknown, bars: number): CompactMelodyBar[] {
  const lines = Array.isArray(noteDsl)
    ? noteDsl.filter((line): line is string => typeof line === 'string')
    : typeof noteDsl === 'string'
      ? noteDsl.split(/\r?\n/).map(line => line.trim()).filter(Boolean)
      : [];
  const byBar = new Map<number, CompactMelodyNote[]>();
  const allowedDegrees = new Set(Object.keys(DEGREE_PC));
  const allowedRoles = new Set(['topline', 'hook', 'arp', 'harmony', 'low_harmony', 'ornament', 'landing', 'repeat', 'resolve']);

  for (const line of lines) {
    const parts = line.trim().split(':');
    if (parts.length < 4) continue;
    const [position, degreeOctave, durationText, velocityText, role] = parts;
    const dot = position.indexOf('.');
    if (dot < 1) continue;
    const bar = Math.round(Number(position.slice(0, dot)));
    const beat = Number(position.slice(dot + 1));
    const degreeMatch = degreeOctave.match(/^([b#]?\d)@(-?\d+)$/);
    if (!degreeMatch) continue;
    const degree = degreeMatch[1];
    if (!allowedDegrees.has(degree)) continue;
    if (!Number.isFinite(bar) || bar < 1 || bar > bars || !Number.isFinite(beat) || beat < 0 || beat >= 4) continue;
    const duration = Math.max(0.125, Math.min(4 - beat, safeNumber(Number(durationText), 0.5)));
    const octave = Math.max(3, Math.min(6, Math.round(safeNumber(Number(degreeMatch[2]), 5))));
    const velocity = Math.max(1, Math.min(127, Math.round(safeNumber(Number(velocityText), 82))));
    if (!byBar.has(bar)) byBar.set(bar, []);
    byBar.get(bar)!.push({
      degree,
      beat: Math.round(beat * 1000) / 1000,
      duration: Math.round(duration * 1000) / 1000,
      octave,
      velocity,
      role: typeof role === 'string' && allowedRoles.has(role) ? role : undefined,
    });
  }

  return [...byBar.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([bar, notes]) => ({
      bar,
      notes: notes.sort((a, b) => a.beat - b.beat),
    }));
}

function normalizeReferenceLayout(layout: unknown): IdeaLayout {
  if (layout === 'single_line' || layout === 'arp_with_topline' || layout === 'integrated_chord_melody') return layout;
  if (layout === 'integrated') return 'integrated_chord_melody';
  if (layout === 'melody_with_context') return 'arp_with_topline';
  return 'arp_with_topline';
}

function cleanIdeaTitle(value: unknown, fallback: string): string {
  if (typeof value !== 'string') return fallback;
  const title = value.trim();
  if (!title || /[\u3400-\u9fff]/.test(title)) return fallback;
  return title.replace(/[^\x20-\x7e]/g, '').slice(0, 48).trim() || fallback;
}

function compactFromReferenceIdea(raw: any, index: number, req: MidiIdeaGenerateRequest): CompactIdea {
  const source = raw && typeof raw === 'object' ? raw : {};
  const bars = Math.max(1, Math.min(16, Math.round(safeNumber(source.bars, req.bars))));
  const primaryInstrument = source.primaryInstrument && typeof source.primaryInstrument === 'object'
    ? source.primaryInstrument
    : source.instrument && typeof source.instrument === 'object'
      ? source.instrument
      : { program: 24, programName: GM_MELODIC[24], family: 'guitar', role: 'arp+topline' };
  const fallbackTitle = typeof primaryInstrument.programName === 'string'
    ? primaryInstrument.programName
    : `Reference Melody ${index + 1}`;
  return {
    id: typeof source.id === 'string' ? source.id : `reference-idea-${index + 1}`,
    title: cleanIdeaTitle(source.title, fallbackTitle),
    description: typeof source.patternCard === 'string' ? source.patternCard : 'Reference-guided melody loop idea.',
    key: typeof source.key === 'string' ? source.key : (req.key || 'F minor'),
    scale: source.scale === 'harmonic_minor' || source.scale === 'minor_pentatonic' || source.scale === 'blues_minor'
      ? source.scale
      : 'natural_minor',
    mode: typeof source.mode === 'string' ? source.mode : 'minor',
    bpm: safeNumber(source.bpm, req.bpm),
    bars,
    loopType: source.loopType === 'hook_melody' || source.loopType === 'arp_loop' || source.loopType === 'chord_melody'
      ? source.loopType
      : loopTypeFromLayoutValue(source.layout),
    layout: normalizeReferenceLayout(source.layout),
    productionNotes: typeof source.productionNotes === 'string' ? source.productionNotes : '',
    dawTips: Array.isArray(source.dawTips) ? source.dawTips : [],
    vstSuggestions: Array.isArray(source.vstSuggestions) ? source.vstSuggestions : [],
    instrumentChoice: typeof source.instrumentChoice === 'string' ? source.instrumentChoice : '',
    primaryInstrument,
    moodTags: ['reference-guided', req.subStyle],
    chords: Array.isArray(source.chords) ? source.chords : DEFAULT_CHORDS.map((chord, chordIndex) => ({ bar: chordIndex + 1, degree: chord.degree })),
    melody: parseNoteDsl(
      source.noteDsl
        || source.noteDSL
        || source.notesDsl
        || source.notesDSL
        || source.loopDsl
        || source.loopDSL
        || source.melodyDsl
        || source.melodyDSL
        || source.dsl,
      bars,
    ),
  };
}

function parseReferenceBasedIdeas(text: string, req: MidiIdeaGenerateRequest): MidiIdea[] {
  const jsonText = extractJsonObject(text);
  if (!jsonText) return [];
  const parsed = JSON.parse(jsonText);
  const rawIdeas = Array.isArray(parsed?.ideas)
    ? parsed.ideas
    : Array.isArray(parsed)
      ? parsed
      : parsed?.idea
        ? [parsed.idea]
        : [];
  return rawIdeas
    .map((raw: any, index: number) => compactToIdea(compactFromReferenceIdea(raw, index, req), index, req))
    .filter((idea: MidiIdea | null): idea is MidiIdea => Boolean(idea))
    .sort((a: MidiIdea, b: MidiIdea) => (b.score || 0) - (a.score || 0));
}

async function buildIdeasPrompt(req: MidiIdeaGenerateRequest): Promise<PromptPayload> {
  const count = Math.max(4, Math.min(12, Math.round(req.count || 8)));
  const instrumentContext = await buildIdeaPromptContext(req);
  return {
    maxTokens: 16384,
    temperature: 0.95,
    systemPrompt: `You are an elite hip-hop melody and chord loop generator.
Return ONLY valid JSON.
Do not output MIDI note numbers. Output compact music patterns only.
Each idea must cover EXACTLY the requested number of bars. If bars=8, output melody bars 1 through 8.
Focus only on melody and chord context. Do not generate drums or bass.
All user-visible Chinese text must be Simplified Chinese (简体中文). Never use Traditional Chinese (繁體中文).

Music theory rules:
- Use scale degrees, not MIDI notes.
- Allowed melody degrees:
  natural_minor: 1, 2, b3, 4, 5, b6, b7
  harmonic_minor: 1, 2, b3, 4, 5, b6, 7
  minor_pentatonic: 1, b3, 4, 5, b7
  blues_minor: 1, b3, 4, b5, 5, b7
- Strong beats 0 and 2 should usually be chord tones.
- Outside notes must be rare, short, offbeat, and resolve stepwise.
- Avoid random jumping. Use motifs, repetition, rests, and small variations.
- Repeated notes are allowed only when they sound intentional. Avoid do-do-do-do mechanical runs unless there is clear accent variation, rest, octave change, neighbor answer, or rhythmic purpose.
- Do not repeat the exact same pitch more than 2-3 times in a row in the topline. If a motif needs repetition, vary the last repeat with a neighbor tone, octave shift, rest, or landing tone.
- A producer should be able to drag the compiled MIDI into a DAW and hear a coherent loop.

Use ONLY this request's weighted GM instrument pool. The pool is managed in the local style library and is the main source of truth for style-appropriate instruments.
Do not use a generic quota of pad + electric piano + piano + guitar.
If the style pool is dominated by one family, it is correct to use that family repeatedly across the batch.
Create variety through rhythm, voicing, register, density, articulation, and motif shape first; instrument-family variety is optional and secondary.

${formatInstrumentCandidates('Primary / one-instrument idea candidates', instrumentContext.primary)}

${formatInstrumentCandidates('Harmony / context candidates', instrumentContext.harmony)}

${formatInstrumentCandidates('Texture / color candidates', instrumentContext.texture)}

Layout rules:
- integrated: one harmony-capable instrument carries both chord tones and melody. Use only when the chosen instrument naturally does this in the target style.
- melody_with_context: a lead/bell/flute/synth line plus a light context instrument. Context must come from harmony candidates and may be omitted when the style is usually one-instrument-led.
- single_line: pure melody line; use only when the line stands alone. No forced chord bed.
- Do not force a mix of layouts. Let the style pool and references decide whether the batch is guitar-led, piano-led, flute-led, synth-led, pad-led, or mixed.
- For integrated ideas, primaryInstrument should be harmony-capable and contextInstrument may be omitted.
- For melody_with_context ideas, primaryInstrument should be the melodic color and contextInstrument should be subtle. Do not add pad/keys context just to fill space.

Output shape:
{
  "ideas": [
    {
      "id": "A",
      "title": "Late Bell Motif",
      "description": "中文说明，2句话，约45-80个中文字符，说明这个loop的情绪、律动、适合怎么在beat里使用。",
      "productionNotes": "中文制作备注，说明这个loop的核心处理思路，不要超过60个中文字符。",
      "dawTips": ["中文DAW使用提示1", "中文DAW使用提示2"],
      "vstSuggestions": ["中文VST建议1", "中文VST建议2"],
      "instrumentChoice": "中文说明为什么选择这个乐器类型，以及可替换的同类音色。",
      "key": "F minor",
      "scale": "natural_minor",
      "mode": "minor",
      "bpm": 140,
      "bars": 8,
      "layout": "integrated",
      "voicingStyle": "topline_over_chords",
      "primaryInstrument": { "program": 5, "programName": "Electric Piano 2 (Rhodes)", "family": "keys", "role": "lead+harmony" },
      "contextInstrument": null,
      "moodTags": ["dark", "sparse"],
      "chords": [{ "bar": 1, "degree": "i" }, { "bar": 2, "degree": "VI" }],
      "melody": [
        { "bar": 1, "notes": [{ "degree": "1", "beat": 0, "duration": 0.5, "octave": 5, "velocity": 84 }] }
      ]
    }
  ]
}`,
    userPrompt: `Generate ${count} different melody/chord loop ideas.
Target style: ${req.style} / ${req.subStyle}
Requested key: ${req.key || 'choose a fitting minor key'}
BPM: ${req.bpm}
Bars: ${req.bars}

Hard requirements:
- Every idea.bars must equal ${req.bars}.
- Every idea.melody must contain bars 1 through ${req.bars}; do not return only one bar.
- Every idea.title must be English only, 2 to 5 words, like "Late Bell Motif" or "Rhodes Chord Loop". Do not use Chinese in title.
- Every idea.description must be Simplified Chinese (简体中文), 2 concise sentences, about 45-80 Chinese characters. Do not write English or Traditional Chinese here.
- Every idea.productionNotes, instrumentChoice, dawTips, and vstSuggestions must be Simplified Chinese (简体中文), not Traditional Chinese (繁體中文), and useful for beatmaking.
- Each bar should have 1 to 6 melody notes, with rests. Sparse sustained ideas are allowed when musical.
- Use chord degrees such as i, VI, III, VII, iv, v, bVII.
- Use scale-degree melody, never midiNote.
- Make each idea a coherent beatmaker-style melody/chord loop, not random notes.
- Return a style-faithful batch. Do not balance instruments or layouts artificially; repeat the style's core instrument family when that is what the genre needs.${buildCreativeIntentPrompt(req.creativeIntent)}`,
  };
}

async function buildReferenceIdeasPrompt(req: MidiIdeaGenerateRequest): Promise<PromptPayload | null> {
  if (!config.useMelodyDslReferences) {
    console.log('[References] MIDI idea reference injection is disabled by configuration.');
    return null;
  }

  const count = Math.max(1, Math.min(6, Math.round(req.count || 3)));
  const instrumentContext = await buildIdeaPromptContext(req);
  const candidatePool: GMInstrumentPool = {
    primary: instrumentContext.primary,
    harmony: instrumentContext.harmony,
    texture: instrumentContext.texture,
  };
  const assignments = buildTargetAssignments(req.loopType, count, candidatePool);
  const layouts = [...new Set(assignments.map(assignment => assignment.layout))];
  const referenceSections: string[] = [];
  const referenceWarnings: string[] = [];
  let totalReferences = 0;

  for (const layout of layouts) {
    const refs = await findCuratedMidiReferences({
      styleId: req.style,
      subStyleId: req.subStyle,
      bpm: req.bpm,
      bars: req.bars,
      targetLayout: layout,
      limit: 3,
    });
    if (refs.length === 0) {
      referenceWarnings.push(`No approved ${layout} references found for ${req.style}/${req.subStyle}.`);
      continue;
    }
    const targetLoopType = LAYOUT_LOOP_TYPE[layout];
    const matching = refs.filter(ref => ref.layout === layout || ref.loopType === targetLoopType).length;
    if (matching < Math.min(2, refs.length)) {
      referenceWarnings.push(`Not enough ${layout} references, fallback to general ${req.subStyle} references.`);
    }
    totalReferences += refs.length;
    referenceSections.push([
      `REFERENCE GROUP: ${LOOP_TYPE_LABELS[targetLoopType]} / ${layout}`,
      formatReferencesForPrompt(refs),
    ].join('\n'));
  }
  if (totalReferences === 0) {
    console.log(`[References] No eligible MIDI idea references for ${req.style}/${req.subStyle}; using the standard prompt.`);
    return null;
  }
  console.log(`[References] Injecting ${totalReferences} MIDI idea reference(s) for ${req.style}/${req.subStyle}.`);

  const requestedLoopType = normalizeLoopType(req.loopType);
  const assignmentText = formatTargetAssignments(assignments);
  const referenceText = referenceSections.join('\n\n');
  const warningText = referenceWarnings.length
    ? `\nReference warnings:\n${referenceWarnings.map(warning => `- ${warning}`).join('\n')}\n`
    : '';

  return {
    maxTokens: 16384,
    temperature: 0.85,
    systemPrompt: `You are a hip-hop MIDI loop producer.

Your task is to generate new style-aware melody ideas for beatmaker inspiration.

Do not create a full song.
Do not generate drums.
Do not generate bass.
Do not generate usage guide.
Focus only on good loop melodies.

Study the reference Pattern Cards and Note DSL examples.
Do not copy them exactly.
Learn their phrase logic, rhythm placement, density, rests, motif reuse, landing notes, and variation style.
References are intentionally sampled randomly from the same style, and may use different keys, BPMs, or bar lengths. Use them to learn writing style, not to match their metadata.
Pay special attention to PATTERN CARD fields named MOTIF LOGIC, HARMONIC RHYTHM, and PHRASE ARC. These describe why the notes work, not just where notes are placed.

Rules:
- Generate new melodies, not copies of the references.
- The batch must be highly diverse. Do not make near-duplicates with only different instruments or a few changed notes.
- Each idea must use a clearly different creative strategy: different contour, rhythm grid, rest pattern, register, chord rhythm, motif shape, and phrase ending.
- All user-visible Chinese text must be Simplified Chinese (简体中文). Never use Traditional Chinese (繁體中文).
- Focus on ${req.style} / ${req.subStyle} melodic loops, including single-line hooks, arpeggiated chord loops, and integrated chord-melody loops when the references support them.
- Do not always generate single-line bell melodies.
- Follow each idea's assigned targetLoopType and targetLayout exactly.
- Use the matching reference group for each idea's targetLayout.
- If references contain stacked notes, long chord tones, or arpeggios, generate noteDsl with harmony/arp/topline roles.
- Use simple but catchy minor-key motifs, repeated with small variations.
- Every idea must have a clear motif logic: introduce a short cell, repeat it recognizably, answer it, then make a small turnaround. Do not scatter unrelated notes.
- Keep enough space for drums and 808.
- Avoid filling every beat, but do not remove sustained harmony tones when the layout needs them.
- Avoid random scale runs.
- Avoid overly complex jazz harmony.
- Avoid classical-sounding melody.
- Avoid melody changing completely every bar.
- Avoid constant 8th-note movement.
- Avoid random note placement. Each note should function as one of: motif repeat, answer, pickup, landing, tension, release, or chord color.
- Avoid mechanical repeated-note toplines. Repetition should feel like a hook with accents and response, not a stuck key.
- Phrase endings should land on chord tones such as 1, b3, 5, or b7.
- Final bar should loop naturally back to bar 1.
- Prefer producer-like simplicity over musical complexity.
- Use Note DSL only for note content.
- Supported note roles: topline, hook, arp, harmony, low_harmony, ornament, landing, repeat, resolve.

Instrument selection:
- Loop Type provides structural direction and instrument-family preference, not a hard instrument rule.
- Choose primaryInstrument only from the provided idea-level instrumentCandidates.
- The provided idea-level instrumentCandidates are already style-ranked. Higher-weight candidates should usually win over generic loop-type habits.
- Do not use a generic quota such as pad + electric piano + piano + guitar.
- If the style or references are clearly guitar-led, piano-led, flute-led, synth-led, pad-led, bell-led, string-led, or choir-led, it is correct for multiple ideas to use that same family.
- Create contrast through rhythm placement, chord rhythm, register, voicing, density, articulation, phrase ending, and note roles before changing instrument family.
- Do not add a contextInstrument, pad, keys, or harmony layer just to make the idea look complete.
- Do not use an instrument family that is stylistically unlikely just for variety.

Loop Type rules:
- hook_melody: Generate a simple catchy single-line hook. Use hook, topline, landing, ornament, repeat roles. Do not generate sustained chord stacks or dense arpeggios.
- arp_loop: Generate an arpeggiated loop with optional topline. Use arp, harmony, topline, landing roles. Use repeated rhythmic cells and small variations.
- chord_melody: Generate an integrated chord-melody loop. Use harmony, low_harmony, topline, hook, landing roles. Include sustained harmony tones and a simple top melody without overcrowding low register.
- mixed_batch: Follow each assigned idea target; do not output loopType=mixed_batch for any single idea.

Harmonic rhythm rules:
- Bar-level chord labels are only a map, not the actual rhythm.
- It is fine for many bars to start with a chord on beat 0, but not every bar should be a full-bar block.
- In some bars, add small variation: delayed upper voice, beat 1.0/1.5/2.5 chord stab, anticipation near beat 3.5, or a harmony note tied across the bar.
- Do not overdo it. Use 1-3 harmonic rhythm variations in an 8-bar idea, enough to feel alive but still loop-friendly.

Output ONLY JSON with this shape:
{
  "ideas": [
    {
      "id": "A",
      "title": "Nylon Arp Loop",
      "description": "中文说明，2句话，约45-80个中文字符，说明这个loop的情绪、律动、适合怎么在beat里使用。",
      "productionNotes": "中文制作备注，说明这个loop的核心处理思路，不要超过60个中文字符。",
      "dawTips": ["中文DAW使用提示1", "中文DAW使用提示2", "中文DAW使用提示3"],
      "vstSuggestions": ["中文VST建议1", "中文VST建议2"],
      "instrumentChoice": "中文说明为什么选择这个乐器类型，以及可替换的同类音色。",
      "loopType": "hook_melody | arp_loop | chord_melody",
      "key": "${req.key || 'F minor'}",
      "scale": "natural_minor",
      "bpm": ${req.bpm},
      "bars": ${req.bars},
      "layout": "single_line | arp_with_topline | integrated_chord_melody",
      "primaryInstrument": {
        "program": 24,
        "programName": "Acoustic Guitar (nylon)",
        "family": "guitar",
        "role": "arp+topline"
      },
      "patternCard": "...",
      "chords": [{ "bar": 1, "degree": "i" }],
      "noteDsl": [
        "1.0.00:1@4:2.0:76:harmony",
        "1.0.00:b3@4:2.0:72:harmony",
        "1.0.50:5@5:0.5:84:arp",
        "1.2.50:1@6:0.5:86:topline"
      ]
    }
  ]
}`,
    userPrompt: `Generate ${count} different reference-guided melodic loop ideas.

Target:
Style: ${req.style}
SubStyle: ${req.subStyle}
Key: ${req.key || 'F minor'}
BPM: ${req.bpm}
Bars: ${req.bars}
Target Loop Type: ${requestedLoopType} (${LOOP_TYPE_LABELS[requestedLoopType]})

Idea-level target layout assignment:
${assignmentText}
${warningText}

Reference Examples:
${referenceText}

Hard requirements:
- Return exactly ${count} ideas.
- The ${count} ideas must feel like separate beat ideas, not variations of one idea.
- Do not reuse the same noteDsl rhythm skeleton across ideas.
- Do not reuse the same chord progression, first-bar motif, landing pattern, or contour in more than one idea.
- For each idea, internally reuse one motif cell across bars with small changes. Different ideas should use different motif cells.
- Across the batch, include contrast in at least five of these dimensions: layout, chord rhythm, density, register, syncopation, phrase length, articulation, voicing, harmonic movement, role balance.
- If two ideas share a layout, they must still differ strongly in rhythm, register, motif shape, and harmonic movement.
- Every idea.id must match its assigned label: ${assignments.map(assignment => assignment.label).join(', ')}.
- Every idea.title must be English only, 2 to 5 words, like "Nylon Arp Loop", "Rhodes Chord Hook", or "Muted Pluck Topline". Do not use Chinese in title.
- Every idea.loopType must match its assigned targetLoopType.
- Every idea.layout must match its assigned targetLayout.
- Every idea.description must be Simplified Chinese (简体中文), 2 concise sentences, about 45-80 Chinese characters. Do not write English or Traditional Chinese here.
- In description, explain the loop's mood, motion, and practical beat usage; do not repeat the instrument name/key/BPM/layout.
- Every idea.productionNotes must be Simplified Chinese (简体中文), not Traditional Chinese (繁體中文), and practical, focused on arrangement or processing choices.
- Every idea.dawTips must contain 2 to 3 short Simplified Chinese (简体中文) tips for how to place, duplicate, edit, or arrange this MIDI loop in a DAW. Do not use Traditional Chinese.
- Every idea.vstSuggestions must contain 2 to 3 Simplified Chinese (简体中文) VST or sound-design suggestions, such as instrument family, texture, effects, or preset direction. Do not use Traditional Chinese.
- Every idea.instrumentChoice must be Simplified Chinese (简体中文), not Traditional Chinese (繁體中文), and explain the chosen instrument type plus one possible alternative color.
- Every idea.primaryInstrument must be chosen from that idea's instrumentCandidates, preferably from the highest-weight candidates unless the reference group strongly suggests another listed candidate.
- Each idea must include noteDsl covering the requested loop shape.
- If layout = single_line, use 1 to 6 topline notes per bar.
- If layout = arp_with_topline or integrated_chord_melody, allow harmony/arp notes in addition to topline notes.
- Do not count sustained harmony notes as melody density.
- Do not force every output to be sparse single-line melody.
- Do not write notes as isolated random events. Make bars 1-2 introduce the cell, bars 3-4 answer it, bars 5-6 repeat or lift it, and bars 7-8 turn it around.
- Avoid long same-pitch runs. If the same pitch appears repeatedly, break it with a rest, neighbor degree, octave change, velocity accent, or phrase-ending landing.
- For chord/harmony roles, do not place every harmony note only at beat 0 with duration 4. Use occasional delayed voices, short stabs, or overlap, but keep some simple downbeat anchors.
- Use degree values: 1, b2, 2, b3, 3, 4, b5, 5, b6, 6, b7, 7.
- Use roles only from: topline, hook, arp, harmony, low_harmony, ornament, landing, repeat, resolve.
- Beat is bar-local and must be 0 to 3.999.
- Duration is in beats and must be at least 0.125.
- Choose one primaryInstrument based on style first, then layout.
- Do not add or swap instruments only to make the batch look balanced.
- Keep enough space for drums and 808.
- Do not include MIDI note numbers.
- Do not include drums, bass, or full beat tracks.${buildCreativeIntentPrompt(req.creativeIntent)}`,
  };
}

type IdeaGenerationMeta = {
  provider?: string;
  model?: string;
  tokensUsed?: number;
  generationTimeMs?: number;
};

export function midiIdeaToPlan(idea: MidiIdea, req: MidiIdeaGenerateRequest, generationMeta?: IdeaGenerationMeta): CompositionPlan {
  const layout = idea.layout || 'melody_with_context';
  const isIntegratedLayout = layout === 'integrated' || layout === 'integrated_chord_melody' || layout === 'arp_with_topline';
  const tracks: CompositionTrack[] = [];
  const primaryTrack: CompositionTrack = {
    name: `${idea.instrument.programName} - ${idea.title}`,
    type: isIntegratedLayout ? 'chords' : 'melody',
    kind: 'melodic',
    instrument: {
      name: idea.instrument.programName,
      family: idea.instrument.family || 'melodic',
      program: idea.instrument.program,
      programName: idea.instrument.programName,
    },
    role: isIntegratedLayout ? 'lead+harmony' : 'lead',
    importance: 'primary',
    density: idea.melodyNotes.length / Math.max(1, idea.bars) <= 4 ? 'sparse' : 'medium',
    behavior: `${layout} ${idea.voicingStyle || 'loop'} generated from compact theory pattern.`,
    midiChannel: 0,
    program: idea.instrument.program,
    programName: idea.instrument.programName,
    notes: layout === 'integrated' || layout === 'integrated_chord_melody'
      ? [...(idea.chordNotes || []), ...idea.melodyNotes].sort((a, b) => a.beat - b.beat)
      : idea.melodyNotes,
  };
  tracks.push(primaryTrack);

  if (layout === 'melody_with_context' && idea.contextInstrument && idea.chordNotes && idea.chordNotes.length > 0) {
    tracks.unshift({
      name: `${idea.contextInstrument.programName} - Context`,
      type: 'chords',
      kind: 'melodic',
      instrument: {
        name: idea.contextInstrument.programName,
        family: idea.contextInstrument.family || 'harmony',
        program: idea.contextInstrument.program,
        programName: idea.contextInstrument.programName,
      },
      role: 'chords',
      importance: 'support',
      density: 'sparse',
      behavior: 'Light theory-checked context for the melody idea.',
      midiChannel: 1,
      program: idea.contextInstrument.program,
      programName: idea.contextInstrument.programName,
      notes: idea.chordNotes,
    });
  }

  return normalizeCompositionVelocity({
    meta: {
      style: req.style,
      subStyle: req.subStyle,
      bpm: idea.bpm,
      key: idea.key,
      timeSignature: { numerator: 4, denominator: 4 },
      bars: idea.bars,
      ppq: 480,
      swing: 0,
    },
    chordProgression: idea.chordProgression,
    tracks,
    creativeIntent: req.creativeIntent,
    usageGuide: {
      perTrack: [],
      overallNotes: `Beat idea: ${idea.title}. Request loop type: ${normalizeLoopType(req.loopType)}. Idea loop type: ${idea.loopType || loopTypeFromLayoutValue(layout)}. Layout: ${layout}. ${idea.description}`,
    },
    ideaDetails: {
      id: idea.id,
      title: idea.title,
      description: idea.description,
      loopType: idea.loopType,
      layout: idea.layout,
      voicingStyle: idea.voicingStyle,
      moodTags: idea.moodTags,
      productionNotes: idea.productionNotes,
      dawTips: idea.dawTips,
      vstSuggestions: idea.vstSuggestions,
      instrumentChoice: idea.instrumentChoice,
      primaryInstrument: idea.instrument,
    },
    generationMeta,
  });
}

export function attachMidiToIdeas(ideas: MidiIdea[], _req: MidiIdeaGenerateRequest): MidiIdea[] {
  return ideas.map(idea => {
    const instrumentName = idea.instrument?.programName || idea.title || 'Instrument';
    const safeInstrumentName = instrumentName.replace(/[^a-z0-9]+/gi, '_').replace(/^_+|_+$/g, '') || 'Instrument';
    return {
      ...idea,
      fileName: `${safeInstrumentName}_${idea.key.replace(/\s+/g, '_')}_${idea.bpm}bpm.mid`,
    };
  });
}

export async function generateMidiIdeas(
  provider: IAIProvider,
  req: MidiIdeaGenerateRequest,
): Promise<{ ideas: MidiIdea[]; tokensUsed?: number; usage?: AIUsage }> {
  const referencePrompt = await buildReferenceIdeasPrompt(req);
  const prompt = referencePrompt || await buildIdeasPrompt(req);
  saveAiPromptDebug(req, prompt, referencePrompt ? 'reference' : 'standard');
  let response;
  let usage: AIUsage | undefined;
  try {
    response = await provider.generate(prompt);
    usage = mergeUsage(usage, response.usage);
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    if (!message.includes('tokens') && !message.includes('max_tokens') && !message.includes('JSON')) throw err;
    response = await provider.generate({ ...prompt, maxTokens: 32768 });
    usage = mergeUsage(usage, response.usage);
  }

  let ideas = referencePrompt
    ? parseReferenceBasedIdeas(response.text, req)
    : parseIdeas(response.text, req);

  if (ideas.length === 0) {
    console.warn(`[MidiIdeas] Parsed 0 valid ideas, retrying once with strict schema feedback. Response preview: ${response.text.slice(0, 1200)}`);
    const retryPrompt: PromptPayload = {
      ...prompt,
      temperature: Math.min(prompt.temperature, 0.65),
      maxTokens: Math.max(prompt.maxTokens, 32768),
      userPrompt: `${prompt.userPrompt}

Previous output could not be converted into valid Melody DSL ideas.
Return ONLY valid JSON. No markdown fences.
Use this exact top-level shape:
{
  "ideas": [
    {
      "id": "A",
      "title": "English Title",
      "description": "简体中文说明。",
      "productionNotes": "简体中文制作备注。",
      "dawTips": ["简体中文提示1", "简体中文提示2"],
      "vstSuggestions": ["简体中文建议1", "简体中文建议2"],
      "instrumentChoice": "简体中文说明。",
      "loopType": "hook_melody",
      "key": "${req.key || 'F minor'}",
      "scale": "natural_minor",
      "bpm": ${req.bpm},
      "bars": ${req.bars},
      "layout": "single_line",
      "primaryInstrument": { "program": 14, "programName": "Tubular Bells", "family": "bell", "role": "hook" },
      "chords": [{ "bar": 1, "degree": "i" }],
      "noteDsl": ["1.0.00:1@5:0.5:84:hook", "1.2.50:5@5:0.5:86:landing"]
    }
  ]
}
Every idea must include noteDsl as an array of strings using bar.beat:degree@octave:duration:velocity:role.`,
    };
    response = await provider.generate(retryPrompt);
    usage = mergeUsage(usage, response.usage);
    ideas = referencePrompt
      ? parseReferenceBasedIdeas(response.text, req)
      : parseIdeas(response.text, req);
    if (ideas.length === 0) {
      throw new Error(referencePrompt
        ? 'AI did not return valid Melody DSL ideas'
        : 'AI did not return valid compact melody ideas');
    }
  }
  return {
    ideas,
    tokensUsed: response.tokensUsed,
    usage,
  };
}
