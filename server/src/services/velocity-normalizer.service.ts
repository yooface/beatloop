import type { CompositionPlan, CompositionTrack, NoteEvent } from '../types/composition';

const DRUM_TYPES = new Set([
  'kick', '808', 'snare', 'clap', 'hihat', 'percussion', 'drumKit',
  'oh', 'crash', 'cowbell', 'tom', 'ride', 'rimshot', 'tambourine', 'shaker', 'perc',
]);

/**
 * 所有实际输出 MIDI 使用同一安全力度窗口。
 * 参考 MIDI 只能提供节奏与动机，不应把录制时的极端力度带到生成结果中。
 */
export const MIDI_VELOCITY_MIN = 72;
export const MIDI_VELOCITY_MAX = 104;

function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value));
}

function isDrumPlaceholder(track: CompositionTrack, notes: NoteEvent[]) {
  return DRUM_TYPES.has(track.type)
    && notes.length === 1
    && Number(notes[0]?.velocity) <= 1;
}

function trackVelocityCenter(track: Pick<CompositionTrack, 'type' | 'role' | 'name' | 'programName' | 'instrument'>): number {
  const type = String(track.type || '').toLowerCase();
  const role = String(track.role || '').toLowerCase();
  const name = `${track.name || ''} ${track.programName || ''} ${track.instrument?.programName || ''}`.toLowerCase();

  if (type === 'kick' || type === 'snare' || type === 'clap') return 95;
  if (type === '808' || role.includes('bass')) return 91;
  if (type === 'hihat' || type === 'oh' || type === 'shaker' || type === 'tambourine') return 83;
  if (type.includes('crash') || type.includes('perc') || DRUM_TYPES.has(track.type)) return 86;
  if (type === 'pad' || name.includes('pad') || role.includes('texture')) return 82;
  if (type === 'chords' || role.includes('chords') || role.includes('harmony')) return 86;
  if (type === 'melody' || type === 'counterMelody' || role.includes('lead') || role.includes('counter')) return 91;
  return 88;
}

/** 以音符自身位置生成稳定的小幅变化，避免设备或本次生成间的随机响度漂移。 */
function deterministicVariation(track: Pick<CompositionTrack, 'name' | 'type'>, note: NoteEvent, index: number): number {
  const seed = `${track.name}|${track.type}|${note.beat}|${note.midiNote}|${index}`;
  let hash = 0;
  for (let i = 0; i < seed.length; i++) hash = ((hash * 31) + seed.charCodeAt(i)) >>> 0;
  return (hash % 9) - 4;
}

/**
 * 忽略来源速度，统一映射到平台标准窗口内。
 * 只保留由轨道职责和稳定微变化产生的 1-2 dB 左右动态差异。
 */
export function normalizeNoteVelocity(
  track: Pick<CompositionTrack, 'name' | 'type' | 'role' | 'programName' | 'instrument'>,
  note: NoteEvent,
  index: number,
): number {
  const center = trackVelocityCenter(track);
  return clamp(center + deterministicVariation(track, note, index), MIDI_VELOCITY_MIN, MIDI_VELOCITY_MAX);
}

export function normalizeTrackVelocities(track: CompositionTrack, notes: NoteEvent[] = track.notes || []): NoteEvent[] {
  // AI 的单个 velocity=1 鼓占位符用于让 MIDI 编译器选择模板，不能提前升高。
  if (isDrumPlaceholder(track, notes)) return notes;

  return notes.map((note, index) => ({
    ...note,
    velocity: normalizeNoteVelocity(track, note, index),
  }));
}

/** 保留旧调用方的元数据字段；统一策略不再依赖输入力度的全局倍率。 */
export function calculateVelocityNormalizationGain(_plan: CompositionPlan): number {
  return 1;
}

export function normalizeCompositionVelocity(plan: CompositionPlan): CompositionPlan {
  plan.tracks = (plan.tracks || []).map(track => ({
    ...track,
    notes: normalizeTrackVelocities(track),
  }));

  plan.generationMeta = {
    ...(plan.generationMeta || {}),
    velocityNormalizationGain: 1 as any,
    velocityRange: { min: MIDI_VELOCITY_MIN, max: MIDI_VELOCITY_MAX } as any,
  } as any;

  return plan;
}
