import type { ChordEntry, CompositionPlan, CompositionTrack, NoteEvent } from '../types/composition';
import type { MidiIdea, MidiIdeaGenerateRequest } from '../types/midi-ideas';
import type { IAIProvider, PromptPayload } from './ai';
import { compileCompositionToMidi } from './midi-compiler.service';

type ScaleName = 'natural_minor' | 'harmonic_minor' | 'minor_pentatonic' | 'blues_minor';

interface CompactMelodyNote {
  degree: string;
  beat: number;
  duration: number;
  octave?: number;
  velocity?: number;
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
  instrument?: { program?: number; programName?: string; role?: string };
  moodTags?: string[];
  chords?: CompactChord[];
  melody?: CompactMelodyBar[];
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
      lastMidi = midiNote;

      output.push({
        beat: (bar.bar - 1) * 4 + rawNote.beat,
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
  for (let bar = 1; bar <= bars; bar++) {
    const chord = currentChord(chords, bar);
    const tones = chordToneDegrees(chord.degree);
    for (const degree of tones.slice(0, 4)) {
      notes.push({
        beat: (bar - 1) * 4,
        duration: chord.beats ?? 4,
        midiNote: degreeToMidi(rootPc, degree, 3),
        velocity: 54,
      });
    }
  }
  return notes;
}

function compactToIdea(raw: CompactIdea, index: number, req: MidiIdeaGenerateRequest): MidiIdea | null {
  const requestedBars = Math.max(1, Math.min(16, Math.round(req.bars)));
  const key = typeof raw.key === 'string' ? raw.key : (req.key || 'C minor');
  const scale: ScaleName = raw.scale && SCALE_DEGREES[raw.scale] ? raw.scale : 'natural_minor';
  const chords = normalizeCompactChords(raw.chords, requestedBars);
  const melody = normalizeCompactMelody(raw.melody, requestedBars);
  const compiled = validateAndCompileMelody(melody, chords, scale, key);
  if (compiled.notes.length < Math.max(4, Math.ceil(requestedBars * 0.75))) return null;

  const chordProgression: ChordEntry[] = Array.from({ length: requestedBars }, (_, barIndex) => {
    const chord = currentChord(chords, barIndex + 1);
    return {
      bar: barIndex + 1,
      chord: chordDisplay(parseRootPc(key), chord.degree),
      beats: chord.beats ?? 4,
    };
  });
  const idea: MidiIdea = {
    id: typeof raw.id === 'string' ? raw.id : `idea-${index + 1}`,
    title: typeof raw.title === 'string' ? raw.title : `Melody Idea ${index + 1}`,
    description: typeof raw.description === 'string' ? raw.description : '',
    type: 'melody',
    key,
    mode: raw.mode || scale,
    bpm: Math.max(40, Math.min(200, Math.round(safeNumber(raw.bpm, req.bpm)))),
    bars: requestedBars,
    instrument: {
      program: Math.max(0, Math.min(127, Math.round(safeNumber(raw.instrument?.program, 14)))),
      programName: typeof raw.instrument?.programName === 'string' ? raw.instrument.programName : 'Tubular Bells',
    },
    moodTags: Array.isArray(raw.moodTags) ? raw.moodTags.filter((tag): tag is string => typeof tag === 'string').slice(0, 6) : [],
    chordProgression,
    melodyNotes: compiled.notes,
    chordNotes: buildChordNotes(chords, key, requestedBars),
  };

  const score = scoreIdea(idea) - compiled.penalties;
  idea.score = score;
  idea.scoreNotes = [
    ...(score >= 50 ? ['passed theory guard'] : ['weak theory score']),
    ...compiled.notesInfo,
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

function buildIdeasPrompt(req: MidiIdeaGenerateRequest): PromptPayload {
  const count = Math.max(4, Math.min(12, Math.round(req.count || 8)));
  return {
    maxTokens: 16384,
    temperature: 0.95,
    systemPrompt: `You are an elite hip-hop melody and chord loop generator.
Return ONLY valid JSON.
Do not output MIDI note numbers. Output compact music patterns only.
Each idea must cover EXACTLY the requested number of bars. If bars=8, output melody bars 1 through 8.
Focus only on melody and chord context. Do not generate drums or bass.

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
- A producer should be able to drag the compiled MIDI into a DAW and hear a coherent loop.

Use one GM instrument family per idea. Pick from this General MIDI palette:
- 8 Celesta, 9 Glockenspiel, 10 Music Box, 11 Vibraphone, 14 Tubular Bells, 15 Dulcimer
- 4 Electric Piano 1, 5 Electric Piano 2, 24 Nylon Guitar, 27 Clean Guitar
- 80 Square Lead, 81 Saw Lead, 88 New Age Pad, 89 Warm Pad, 98 Crystal FX
The program number and programName must match the selected GM instrument.

Output shape:
{
  "ideas": [
    {
      "id": "A",
      "title": "Late Bell Motif",
      "description": "short producer-facing description",
      "key": "F minor",
      "scale": "natural_minor",
      "mode": "minor",
      "bpm": 140,
      "bars": 8,
      "instrument": { "program": 14, "programName": "Tubular Bells", "role": "bell" },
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
- Each bar should have 2 to 6 melody notes, with rests.
- Use chord degrees such as i, VI, III, VII, iv, v, bVII.
- Use scale-degree melody, never midiNote.
- Make each idea a coherent beatmaker-style melody/chord loop, not random notes.`,
  };
}

export function midiIdeaToPlan(idea: MidiIdea, req: MidiIdeaGenerateRequest): CompositionPlan {
  const tracks: CompositionTrack[] = [
    {
      name: 'Chord Context',
      type: 'chords',
      kind: 'melodic',
      instrument: { name: 'Electric Piano 1', program: 4, programName: 'Electric Piano 1' },
      role: 'chords',
      importance: 'support',
      density: 'sparse',
      behavior: 'Theory-checked chord context for the melody idea.',
      midiChannel: 0,
      program: 4,
      programName: 'Electric Piano 1',
      notes: idea.chordNotes || [],
    },
    {
      name: `${idea.instrument.programName} - ${idea.title}`,
      type: 'melody',
      kind: 'melodic',
      instrument: { name: idea.instrument.programName, program: idea.instrument.program, programName: idea.instrument.programName },
      role: 'lead',
      importance: 'primary',
      density: idea.melodyNotes.length / Math.max(1, idea.bars) <= 4 ? 'sparse' : 'medium',
      behavior: 'Standalone melody idea generated from compact theory pattern.',
      midiChannel: 1,
      program: idea.instrument.program,
      programName: idea.instrument.programName,
      notes: idea.melodyNotes,
    },
  ];

  return {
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
    usageGuide: {
      perTrack: [],
      overallNotes: `MIDI idea: ${idea.title}. ${idea.description}`,
    },
  };
}

export async function attachMidiToIdeas(ideas: MidiIdea[], req: MidiIdeaGenerateRequest): Promise<MidiIdea[]> {
  const result: MidiIdea[] = [];
  for (const idea of ideas) {
    const compiled = await compileCompositionToMidi(midiIdeaToPlan(idea, req));
    result.push({
      ...idea,
      midiDataBase64: compiled.midiBuffer.toString('base64'),
      fileName: `${idea.title.replace(/[^a-z0-9]+/gi, '_')}_${idea.key.replace(/\s+/g, '_')}_${idea.bpm}bpm.mid`,
    });
  }
  return result;
}

export async function generateMidiIdeas(
  provider: IAIProvider,
  req: MidiIdeaGenerateRequest,
): Promise<{ ideas: MidiIdea[]; tokensUsed?: number }> {
  const prompt = buildIdeasPrompt(req);
  let response;
  try {
    response = await provider.generate(prompt);
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    if (!message.includes('tokens') && !message.includes('max_tokens') && !message.includes('JSON')) throw err;
    response = await provider.generate({ ...prompt, maxTokens: 32768 });
  }

  const ideas = parseIdeas(response.text, req);
  if (ideas.length === 0) {
    throw new Error('AI did not return valid compact melody ideas');
  }
  return {
    ideas,
    tokensUsed: response.tokensUsed,
  };
}
