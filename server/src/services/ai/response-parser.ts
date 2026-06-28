// Response Parser — robustly extracts JSON from AI responses

import type { CompositionPlan } from '../../types/composition';

const TRADITIONAL_TO_SIMPLIFIED: Record<string, string> = {
  軌: '轨', 道: '道', 建: '建', 議: '议', 體: '体', 製: '制', 作: '作',
  聲: '声', 音: '音', 樂: '乐', 器: '器', 混: '混', 響: '响',
  頻: '频', 預: '预', 設: '设', 濾: '滤', 讓: '让', 與: '与',
  將: '将', 這: '这', 個: '个', 為: '为', 時: '时', 間: '间',
  後: '后', 對: '对', 應: '应', 選: '选', 擇: '择', 輕: '轻',
  重: '重', 複: '复', 變: '变', 化: '化', 保: '保', 持: '持',
  緊: '紧', 寬: '宽', 過: '过', 於: '于', 會: '会', 處: '处',
  理: '理', 層: '层', 疊: '叠', 節: '节', 奏: '奏', 鼓: '鼓',
  組: '组', 點: '点', 擊: '击', 開: '开', 閉: '闭', 鋪: '铺',
  底: '底', 旋: '旋', 律: '律', 簡: '简', 單: '单', 稱: '称',
  類: '类', 型: '型', 壓: '压', 縮: '缩', 實: '实', 虛: '虚',
  邊: '边', 還: '还', 避: '避', 免: '免', 乾: '干', 淨: '净',
  內: '内', 容: '容', 風: '风', 格: '格', 氣: '气', 氛: '氛',
  長: '长', 短: '短', 彈: '弹', 撥: '拨', 鍵: '键', 盤: '盘',
  鋼: '钢', 琴: '琴', 貝: '贝', 斯: '斯', 給: '给', 調: '调',
  整: '整', 強: '强', 弱: '弱', 滿: '满', 無: '无',
  釋: '释', 放: '放', 閃: '闪', 亮: '亮', 聽: '听', 感: '感',
};

function toSimplifiedChinese(value: string): string {
  return value.replace(/[軌議體製聲樂響頻預設濾讓與將這個為時間後對應選擇輕複變緊寬過於會處層疊節點擊開閉鋪單稱類壓縮實虛邊還乾淨內風氣長彈撥鍵盤鋼貝給調強滿無釋閃聽]/g, ch => TRADITIONAL_TO_SIMPLIFIED[ch] || ch);
}

export class ParseError extends Error {
  constructor(message: string, public readonly recoverable: boolean) {
    super(message);
    this.name = 'ParseError';
  }
}

/** Try to extract a JSON object from arbitrary text */
function extractJsonObject(text: string): string | null {
  // Strategy 1: find the outermost { } pair
  const firstBrace = text.indexOf('{');
  if (firstBrace === -1) return null;

  let depth = 0;
  let inString = false;
  let escaped = false;

  for (let i = firstBrace; i < text.length; i++) {
    const ch = text[i];

    if (escaped) {
      escaped = false;
      continue;
    }

    if (ch === '\\' && inString) {
      escaped = true;
      continue;
    }

    if (ch === '"' && !escaped) {
      inString = !inString;
      continue;
    }

    if (inString) continue;

    if (ch === '{') depth++;
    else if (ch === '}') {
      depth--;
      if (depth === 0) {
        return text.slice(firstBrace, i + 1);
      }
    }
  }

  return null;
}

/** Strip markdown code fences from a string */
function stripMarkdownFences(raw: string): string {
  let text = raw.trim();

  // Remove ```json ... ``` or ``` ... ```
  const fenceMatch = text.match(/```[a-z]*\s*\n?([\s\S]*?)\n?```/);
  if (fenceMatch) {
    return fenceMatch[1].trim();
  }

  // Handle opening fence without closing
  if (text.startsWith('```')) {
    const firstNewline = text.indexOf('\n');
    if (firstNewline !== -1) {
      text = text.slice(firstNewline + 1);
    }
  }
  if (text.endsWith('```')) {
    text = text.slice(0, -3).trim();
  }

  return text;
}

/** Attempt common JSON repairs */
function repairJson(text: string): string {
  let repaired = text;
  // Remove trailing commas before } or ]
  repaired = repaired.replace(/,(\s*[}\]])/g, '$1');
  // Fix missing quotes on keys: { key: → { "key":
  repaired = repaired.replace(/([{,]\s*)([a-zA-Z_$][a-zA-Z0-9_$]*)\s*:/g, '$1"$2":');
  // Fix single-quoted keys: { 'key': → { "key":
  repaired = repaired.replace(/([{,]\s*)'([^']+)'\s*:/g, '$1"$2":');
  return repaired;
}

/** Attempt to salvage a truncated JSON string */
function repairTruncated(text: string): string | null {
  // Remove any trailing incomplete line after the last newline
  const lastNewline = text.lastIndexOf('\n');
  let repaired = lastNewline > 0 ? text.slice(0, lastNewline) : text;

  // Remove trailing comma
  repaired = repaired.replace(/,(\s*)$/, '$1');

  // If we're inside a string, close it
  // Count unescaped quotes — if odd, append a closing quote
  let inString = false;
  let escaped = false;
  let quoteCount = 0;
  for (const ch of repaired) {
    if (escaped) { escaped = false; continue; }
    if (ch === '\\') { escaped = true; continue; }
    if (ch === '"') { inString = !inString; quoteCount++; }
  }
  if (inString) {
    repaired += '"';
  }

  // Close any unclosed arrays and objects by counting brackets
  let depth = 0;
  const stack: string[] = [];
  inString = false;
  escaped = false;
  for (const ch of repaired) {
    if (escaped) { escaped = false; continue; }
    if (ch === '\\') { escaped = true; continue; }
    if (ch === '"') { inString = !inString; continue; }
    if (inString) continue;
    if (ch === '{') stack.push('}');
    else if (ch === '[') stack.push(']');
    else if (ch === '}' || ch === ']') {
      if (stack.length > 0 && stack[stack.length - 1] === ch) stack.pop();
    }
  }
  // Close from innermost to outermost
  const closingCount = stack.length;
  while (stack.length > 0) {
    repaired += stack.pop();
  }

  console.log(`[Parser] Truncation repair applied — closed ${closingCount} brackets`);
  return repaired;
}

const DRUM_TYPES = new Set(['kick', '808', 'snare', 'clap', 'hihat', 'percussion', 'drumKit', 'oh', 'crash', 'cowbell', 'tom', 'ride', 'rimshot', 'tambourine', 'shaker', 'perc']);

const DEGREE_TO_SEMITONE: Record<string, number> = {
  '1': 0,
  '#1': 1,
  b2: 1,
  '2': 2,
  '#2': 3,
  b3: 3,
  '3': 4,
  '4': 5,
  '#4': 6,
  b5: 6,
  '5': 7,
  '#5': 8,
  b6: 8,
  '6': 9,
  '#6': 10,
  b7: 10,
  '7': 11,
};

const KEY_ROOT_TO_PC: Record<string, number> = {
  C: 0,
  'C#': 1,
  Db: 1,
  D: 2,
  'D#': 3,
  Eb: 3,
  E: 4,
  F: 5,
  'F#': 6,
  Gb: 6,
  G: 7,
  'G#': 8,
  Ab: 8,
  A: 9,
  'A#': 10,
  Bb: 10,
  B: 11,
};

function parseKeyRootPc(key: unknown): number {
  if (typeof key !== 'string') return 0;
  const match = key.trim().match(/^([A-G](?:#|b)?)/);
  return match ? KEY_ROOT_TO_PC[match[1]] ?? 0 : 0;
}

function dslDegreeToMidi(degree: string, octave: number, keyRootPc: number): number | null {
  const semitone = DEGREE_TO_SEMITONE[degree.trim()];
  if (semitone === undefined || !Number.isFinite(octave)) return null;
  const pc = (keyRootPc + semitone) % 12;
  return Math.max(0, Math.min(127, Math.round((octave + 1) * 12 + pc)));
}

function parseDslLines(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value
      .filter((line): line is string => typeof line === 'string')
      .map(line => line.trim())
      .filter(Boolean);
  }
  if (typeof value === 'string') {
    return value
      .split(/\r?\n/)
      .map(line => line.trim())
      .filter(Boolean);
  }
  return [];
}

function parseNoteDslLine(line: string, keyRootPc: number) {
  const clean = line.trim();
  if (!clean || clean.startsWith('#') || clean.startsWith('//')) return null;
  const parts = clean.split(':');
  if (parts.length < 4) return null;

  const time = parts[0];
  const pitch = parts[1];
  const duration = Number(parts[2]);
  const velocity = Number(parts[3]);
  const timeMatch = time.match(/^(\d+)\.(.+)$/);
  const pitchMatch = pitch.match(/^([#b]?\d)@(-?\d+)$/);
  if (!timeMatch || !pitchMatch || !Number.isFinite(duration) || !Number.isFinite(velocity)) return null;

  const bar = Number(timeMatch[1]);
  const beatInBar = Number(timeMatch[2]);
  const octave = Number(pitchMatch[2]);
  const midiNote = dslDegreeToMidi(pitchMatch[1], octave, keyRootPc);
  if (!Number.isFinite(bar) || !Number.isFinite(beatInBar) || midiNote === null) return null;

  return {
    beat: Math.max(0, Math.round((((bar - 1) * 4) + beatInBar) * 1000) / 1000),
    duration: Math.max(0.031, Math.round(duration * 1000) / 1000),
    midiNote,
    velocity: Math.max(1, Math.min(127, Math.round(velocity))),
  };
}

function normalizeDslTracks(plan: Record<string, unknown>): void {
  if (Array.isArray(plan.tracks) && plan.tracks.length > 0) return;
  if (!Array.isArray(plan.tracksDsl)) return;

  const meta = plan.meta && typeof plan.meta === 'object' ? plan.meta as Record<string, unknown> : {};
  const keyRootPc = parseKeyRootPc(meta.key);
  plan.tracks = (plan.tracksDsl as unknown[]).map((raw, index) => {
    const track = raw && typeof raw === 'object' ? raw as Record<string, unknown> : {};
    const dsl = parseDslLines(track.dsl ?? track.noteDsl ?? track.notesDsl ?? track.sourceDsl);
    const type = typeof track.type === 'string' ? track.type : inferTrackRole(track.role) === 'bass' ? 'bass' : 'melody';
    const midiChannel = typeof track.midiChannel === 'number'
      ? track.midiChannel
      : typeof track.channel === 'number'
        ? track.channel
        : DRUM_TYPES.has(type)
          ? 9
          : Math.min(index, 8);
    const notes = dsl
      .map(line => parseNoteDslLine(line, keyRootPc))
      .filter((note): note is NonNullable<ReturnType<typeof parseNoteDslLine>> => note !== null)
      .sort((a, b) => a.beat - b.beat || a.midiNote - b.midiNote);

    return {
      name: typeof track.name === 'string' && track.name.trim() ? track.name : `Track ${index + 1}`,
      type,
      kind: typeof track.kind === 'string' ? track.kind : inferTrackKind(type),
      instrument: track.instrument,
      role: typeof track.role === 'string' ? track.role : inferTrackRole(type),
      importance: typeof track.importance === 'string' ? track.importance : (index === 0 ? 'primary' : 'support'),
      density: typeof track.density === 'string' ? track.density : 'medium',
      behavior: typeof track.behavior === 'string' ? track.behavior : 'NoteDSL generated track',
      midiChannel,
      program: typeof track.program === 'number'
        ? track.program
        : track.instrument && typeof track.instrument === 'object' && typeof (track.instrument as Record<string, unknown>).program === 'number'
          ? (track.instrument as Record<string, unknown>).program
          : undefined,
      programName: typeof track.programName === 'string'
        ? track.programName
        : track.instrument && typeof track.instrument === 'object' && typeof (track.instrument as Record<string, unknown>).programName === 'string'
          ? (track.instrument as Record<string, unknown>).programName
          : undefined,
      controlChanges: Array.isArray(track.controlChanges) ? track.controlChanges : undefined,
      pitchBends: Array.isArray(track.pitchBends) ? track.pitchBends : undefined,
      sourceDsl: dsl,
      notes,
    };
  });
  console.log(`[Parser] Converted ${(plan.tracksDsl as unknown[]).length} tracksDsl entries to tracks`);
}

function inferTrackKind(type: unknown): string {
  if (typeof type !== 'string') return 'melodic';
  if (DRUM_TYPES.has(type)) return 'drum';
  if (type === 'fx' || type === 'riser') return 'fx';
  if (type === 'oneShot') return 'oneShot';
  return 'melodic';
}

function inferTrackRole(type: unknown): string {
  if (typeof type !== 'string') return 'lead';
  if (type === 'melody') return 'lead';
  if (type === 'counterMelody') return 'counter';
  if (type === 'pad' || type === 'fx' || type === 'riser') return 'texture';
  if (DRUM_TYPES.has(type)) return 'rhythm';
  if (type === 'oneShot') return 'accent';
  return type;
}

function inferInstrumentName(track: Record<string, unknown>): string {
  if (track.instrument && typeof track.instrument === 'object') {
    const name = (track.instrument as Record<string, unknown>).name;
    if (typeof name === 'string' && name.trim()) return name;
  }
  if (typeof track.programName === 'string' && track.programName.trim()) return track.programName;
  if (typeof track.name === 'string' && track.name.trim()) return track.name.split(' - ')[0] || track.name;
  if (typeof track.type === 'string') return track.type;
  return 'Instrument';
}

/** Auto-repair common AI formatting mistakes in the plan */
function normalizePlan(plan: unknown): void {
  if (!plan || typeof plan !== 'object') return;
  const p = plan as Record<string, unknown>;

  normalizeDslTracks(p);

  // Fix meta.timeSignature: "4/4" → { numerator: 4, denominator: 4 }
  if (p.meta && typeof p.meta === 'object') {
    const meta = p.meta as Record<string, unknown>;
    if (typeof meta.timeSignature === 'string') {
      const parts = (meta.timeSignature as string).split('/');
      if (parts.length === 2) {
        meta.timeSignature = {
          numerator: parseInt(parts[0]) || 4,
          denominator: parseInt(parts[1]) || 4,
        };
        console.log(`[Parser] Auto-fixed timeSignature: string → object`);
      }
    }
    // Ensure ppq is a number
    if (typeof meta.ppq === 'string') {
      meta.ppq = parseInt(meta.ppq as string) || 480;
    }
    // Ensure bpm is a number
    if (typeof meta.bpm === 'string') {
      meta.bpm = parseInt(meta.bpm as string) || 80;
    }
  }

  // Ensure chordProgression entries have required fields
  if (Array.isArray(p.chordProgression)) {
    for (let i = 0; i < (p.chordProgression as unknown[]).length; i++) {
      const entry = (p.chordProgression as unknown[])[i] as Record<string, unknown>;
      if (typeof entry.bar !== 'number') entry.bar = i + 1;
      if (typeof entry.beats !== 'number') entry.beats = 4;
      if (!entry.chord) entry.chord = '?';
    }
  }

  // Ensure each track has required fields
  if (Array.isArray(p.tracks)) {
    for (let i = 0; i < (p.tracks as unknown[]).length; i++) {
      const t = (p.tracks as unknown[])[i] as Record<string, unknown>;
      if (typeof t.midiChannel !== 'number') {
        // If track has 'channel' instead of 'midiChannel', fix it
        if (typeof (t as { channel?: number }).channel === 'number') {
          t.midiChannel = (t as { channel?: number }).channel;
          delete (t as { channel?: number }).channel;
        } else {
          t.midiChannel = i < 5 ? i : 9; // Guess: first 5 tracks melodic, rest drums
        }
        console.log(`[Parser] Auto-fixed midiChannel for track "${t.name || i}"`);
      }
      if (!t.type) {
        t.type = 'melody';
        console.log(`[Parser] Auto-assigned type 'melody' for track "${t.name || i}"`);
      }
      if (!t.name) {
        t.name = `Track ${i + 1}`;
      }
      // Ensure notes array exists
      if (!Array.isArray(t.notes)) {
        t.notes = [];
      }
      if (!t.kind) {
        t.kind = inferTrackKind(t.type);
      }
      if (!t.role) {
        t.role = inferTrackRole(t.type);
      }
      if (!t.importance) {
        t.importance = DRUM_TYPES.has(String(t.type)) ? 'support' : 'support';
      }
      if (!t.density) {
        t.density = t.type === 'pad' || t.type === 'fx' ? 'sparse' : 'medium';
      }
      if (!t.behavior && typeof t.role === 'string') {
        t.behavior = `${t.role} track`;
      }
      if (t.instrument && typeof t.instrument === 'object') {
        const instrument = t.instrument as Record<string, unknown>;
        if (typeof t.program !== 'number' && typeof instrument.program === 'number') {
          t.program = instrument.program;
        }
        if (typeof t.programName !== 'string' && typeof instrument.programName === 'string') {
          t.programName = instrument.programName;
        }
        if (typeof instrument.name !== 'string' || !instrument.name.trim()) {
          instrument.name = inferInstrumentName(t);
        }
        if (typeof instrument.family !== 'string' || !instrument.family.trim()) {
          instrument.family = typeof t.kind === 'string' ? t.kind : inferTrackKind(t.type);
        }
      } else {
        const instrumentName = inferInstrumentName(t);
        t.instrument = {
          name: instrumentName,
          family: typeof t.kind === 'string' ? t.kind : inferTrackKind(t.type),
          program: typeof t.program === 'number' ? t.program : undefined,
          programName: typeof t.programName === 'string' ? t.programName : undefined,
        };
      }
    }
  }

  // Ensure usageGuide exists and has required fields
  if (!p.usageGuide || typeof p.usageGuide !== 'object') {
    p.usageGuide = { perTrack: [], overallNotes: '' };
    console.log(`[Parser] Created empty usageGuide`);
  }
  const ug = p.usageGuide as any;
  if (!Array.isArray(ug.perTrack)) { ug.perTrack = []; console.log(`[Parser] Fixed missing perTrack in usageGuide`); }
  if (typeof ug.overallNotes !== 'string') { ug.overallNotes = ''; console.log(`[Parser] Fixed missing overallNotes in usageGuide`); }

  // If AI used custom fields instead of perTrack/overallNotes, merge them into overallNotes
  const knownKeys = new Set(['perTrack', 'overallNotes']);
  const extraParts: string[] = [];
  for (const key of Object.keys(ug)) {
    if (knownKeys.has(key)) continue;
    const val = ug[key];
    try {
      if (typeof val === 'string') { extraParts.push(`${key}: ${val}`); }
      else if (typeof val === 'object' && val !== null) {
        extraParts.push(`${key}: ${JSON.stringify(val)}`);
      }
    } catch { /* skip */ }
  }
  if (extraParts.length > 0) {
    ug.overallNotes = (ug.overallNotes ? ug.overallNotes + '\n\n' : '') + extraParts.join('\n\n');
    console.log(`[Parser] Merged ${extraParts.length} custom usageGuide fields into overallNotes`);
  }

  // If perTrack is empty, auto-generate from tracks
  if (ug.perTrack.length === 0 && Array.isArray(p.tracks)) {
    for (const t of p.tracks as any[]) {
      ug.perTrack.push({
        trackName: t.name || 'Unknown',
        midiChannel: t.midiChannel ?? 0,
        instrument: t.programName || 'GM Instrument',
        suggestedVST: 'Any compatible VST',
        mixNotes: '',
      });
    }
    console.log(`[Parser] Auto-generated perTrack from ${ug.perTrack.length} tracks`);
  }

  // Ensure perTrack items have midiChannel
  if (Array.isArray(ug.perTrack)) {
    const tracks = p.tracks as Array<Record<string, unknown>> | undefined;
    for (let i = 0; i < (ug.perTrack as unknown[]).length; i++) {
      const item = (ug.perTrack as unknown[])[i] as Record<string, unknown>;
      if (typeof item.midiChannel !== 'number' && tracks?.[i]) {
        item.midiChannel = tracks[i].midiChannel;
        console.log(`[Parser] Auto-filled perTrack midiChannel from track ${i}`);
      }
      if (typeof item.mixNotes === 'string') item.mixNotes = toSimplifiedChinese(item.mixNotes);
      if (typeof item.instrument === 'string') item.instrument = toSimplifiedChinese(item.instrument);
    }
  }

  ug.overallNotes = toSimplifiedChinese(ug.overallNotes);
  if (Array.isArray(p.tracks)) {
    for (const track of p.tracks as Array<Record<string, unknown>>) {
      if (typeof track.behavior === 'string') track.behavior = toSimplifiedChinese(track.behavior);
    }
  }
}

/** Parse and validate AI response into a CompositionPlan */
export function parseCompositionPlan(raw: string): CompositionPlan {
  console.log(`[Parser] Raw response length: ${raw.length}`);
  console.log(`[Parser] First 300 chars: ${raw.slice(0, 300)}`);

  // Step 1: strip markdown fences
  let text = stripMarkdownFences(raw);

  // Step 2: try to extract JSON object from text
  const extracted = extractJsonObject(text);
  if (extracted) {
    text = extracted;
  }

  // Step 3: parse attempts
  let plan: unknown;
  const errors: string[] = [];

  /** Log the exact position where JSON.parse fails */
  function logParseError(e: unknown, label: string, src: string): void {
    const msg = e instanceof SyntaxError ? e.message : String(e);
    // Extract position from "at position X" or "at line X column Y"
    const posMatch = msg.match(/position\s+(\d+)/);
    const lineMatch = msg.match(/line\s+(\d+)\s+column\s+(\d+)/);
    console.error(`[Parser] ${label}: ${msg}`);
    if (posMatch) {
      const pos = parseInt(posMatch[1]);
      const start = Math.max(0, pos - 40);
      const end = Math.min(src.length, pos + 40);
      console.error(`[Parser]   Around position ${pos}: ...${JSON.stringify(src.slice(start, end))}...`);
    } else if (lineMatch) {
      console.error(`[Parser]   Line ${lineMatch[1]}, column ${lineMatch[2]}`);
    }
  }

  // Attempt 3a: direct parse
  try {
    plan = JSON.parse(text);
  } catch (e) {
    logParseError(e, 'Direct parse', text);
    errors.push(`Direct parse: ${e}`);
    // Attempt 3b: repair + parse
    let repaired = '';
    try {
      repaired = repairJson(text);
      plan = JSON.parse(repaired);
    } catch (e2) {
      logParseError(e2, 'Repair parse', repaired || text);
      errors.push(`Repair parse: ${e2}`);

      // Attempt 3c: try the original raw text with extraction
      try {
        const rawExtracted = extractJsonObject(raw);
        if (rawExtracted && rawExtracted !== text) {
          const rawRepaired = repairJson(rawExtracted);
          plan = JSON.parse(rawRepaired);
        } else {
          throw e2;
        }
      } catch (e3) {
        // Attempt 3d: truncation repair
        try {
          const truncated = repairTruncated(text);
          if (truncated) {
            const truncRepaired = repairJson(truncated);
            plan = JSON.parse(truncRepaired);
            console.log(`[Parser] Truncation repair successful`);
          } else {
            throw e3;
          }
        } catch (e4) {
          const truncText = repairTruncated(text);
          logParseError(e4, 'Truncation repair', truncText || text);
          console.error(`[Parser] All parse attempts failed. Errors: ${errors.join(' | ')}`);
          console.error(`[Parser] Text (last 500 chars): ${text.slice(-500)}`);
          throw new ParseError(
            `Failed to parse AI response as JSON. Errors: ${errors.join(' | ')}`,
            false,
          );
        }
      }
    }
  }

  // Step 4: normalize common AI format mistakes
  normalizePlan(plan);

  // Step 5: validate structure
  if (!plan || typeof plan !== 'object') {
    throw new ParseError('Response is not a JSON object', false);
  }

  const p = plan as Record<string, unknown>;

  const fieldErrors: string[] = [];
  if (!p.meta || typeof p.meta !== 'object') fieldErrors.push('meta');
  if (!Array.isArray(p.tracks)) fieldErrors.push('tracks');
  if (!Array.isArray(p.chordProgression)) fieldErrors.push('chordProgression');
  if (!p.usageGuide || typeof p.usageGuide !== 'object') fieldErrors.push('usageGuide');

  if (fieldErrors.length > 0) {
    console.error(`[Parser] Missing fields: ${fieldErrors.join(', ')}. Keys present: ${Object.keys(p).join(', ')}`);
    throw new ParseError(
      `JSON parsed but missing required fields: ${fieldErrors.join(', ')}. Found keys: ${Object.keys(p).join(', ')}`,
      true,
    );
  }

  // Step 5: validate tracks
  const tracks = p.tracks as unknown[];
  for (let i = 0; i < tracks.length; i++) {
    const t = tracks[i] as Record<string, unknown>;
    if (!t.name || !t.type || t.midiChannel === undefined || !Array.isArray(t.notes)) {
      throw new ParseError(
        `Track ${i} ("${t.name || 'unnamed'}") missing required fields (name, type, midiChannel, notes)`,
        true,
      );
    }
  }

  console.log(`[Parser] Success! ${tracks.length} tracks, ${(p.chordProgression as unknown[]).length} chords`);
  return plan as CompositionPlan;
}

/** Build a retry error message for the AI */
export function buildRetryMessage(originalPrompt: string, error: string): string {
  return `${originalPrompt}\n\n[ERROR FROM PREVIOUS ATTEMPT]\nYour previous output was invalid. Error: ${error}\nPlease fix ALL validation errors and return ONLY the corrected JSON. Ensure every track has name, type, midiChannel, and notes. Non-drum tracks should also include instrument, role, importance, density, and behavior. Every note has beat, duration, midiNote, and velocity.`;
}
