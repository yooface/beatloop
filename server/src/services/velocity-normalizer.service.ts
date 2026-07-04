import type { CompositionPlan, CompositionTrack, NoteEvent } from '../types/composition';

const DRUM_TYPES = new Set([
  'kick', '808', 'snare', 'clap', 'hihat', 'percussion', 'drumKit',
  'oh', 'crash', 'cowbell', 'tom', 'ride', 'rimshot', 'tambourine', 'shaker', 'perc',
]);

const TARGET_RMS = 0.72;
const TARGET_PEAK_DENSITY = 2.25;
const MIN_GAIN = 0.6;
const MAX_GAIN = 1.34;

function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value));
}

function typeWeight(track: CompositionTrack): number {
  const type = String(track.type || '').toLowerCase();
  const role = String(track.role || '').toLowerCase();
  const name = `${track.name || ''} ${track.programName || ''} ${track.instrument?.programName || ''}`.toLowerCase();

  if (type === '808' || role.includes('bass')) return 1.28;
  if (type === 'kick' || type === 'snare' || type === 'clap') return 1.18;
  if (type === 'hihat' || type === 'oh' || type === 'shaker' || type === 'tambourine') return 0.62;
  if (type.includes('crash') || type.includes('perc')) return 0.82;
  if (type.includes('pad') || name.includes('pad')) return 0.72;
  if (role.includes('lead') || type.includes('melody')) return 1.05;
  if (DRUM_TYPES.has(track.type)) return 0.95;
  return 1;
}

function validNotes(plan: CompositionPlan) {
  return (plan.tracks || []).flatMap(track => (track.notes || [])
    .filter(note => Number.isFinite(note.beat) && Number.isFinite(note.duration) && Number.isFinite(note.velocity) && note.velocity > 0)
    .map(note => ({ track, note })));
}

function estimateRms(plan: CompositionPlan): number {
  const totalBeats = Math.max(1, (plan.meta?.bars || 1) * (plan.meta?.timeSignature?.numerator || 4));
  let energy = 0;

  for (const { track, note } of validNotes(plan)) {
    const velocity = clamp(note.velocity, 1, 127) / 127;
    const duration = clamp(note.duration || 0.125, 0.05, 4);
    const weight = typeWeight(track);
    energy += velocity * velocity * duration * weight;
  }

  return Math.sqrt(energy / totalBeats);
}

function estimatePeakDensity(plan: CompositionPlan): number {
  const totalBeats = Math.max(1, (plan.meta?.bars || 1) * (plan.meta?.timeSignature?.numerator || 4));
  const bucketSize = 0.25;
  const bucketCount = Math.ceil(totalBeats / bucketSize) + 1;
  const buckets = Array.from({ length: bucketCount }, () => 0);

  for (const { track, note } of validNotes(plan)) {
    const start = clamp(Math.floor(note.beat / bucketSize), 0, bucketCount - 1);
    const end = clamp(Math.ceil((note.beat + Math.max(0.05, note.duration)) / bucketSize), start + 1, bucketCount);
    const contribution = (clamp(note.velocity, 1, 127) / 127) * typeWeight(track);
    for (let i = start; i < end; i++) buckets[i] += contribution;
  }

  return Math.max(...buckets, 0);
}

function scaleNoteVelocity(note: NoteEvent, gain: number): NoteEvent {
  const scaled = Math.round(clamp(note.velocity, 1, 127) * gain);
  return {
    ...note,
    velocity: clamp(scaled, 1, 118),
  };
}

export function calculateVelocityNormalizationGain(plan: CompositionPlan): number {
  const notes = validNotes(plan);
  if (notes.length === 0) return 1;

  const rms = estimateRms(plan);
  const peakDensity = estimatePeakDensity(plan);
  if (rms <= 0) return 1;

  const rmsGain = TARGET_RMS / rms;
  const peakGain = peakDensity > TARGET_PEAK_DENSITY ? TARGET_PEAK_DENSITY / peakDensity : MAX_GAIN;
  return clamp(Math.min(rmsGain, peakGain), MIN_GAIN, MAX_GAIN);
}

export function normalizeCompositionVelocity(plan: CompositionPlan): CompositionPlan {
  const gain = calculateVelocityNormalizationGain(plan);
  if (Math.abs(gain - 1) < 0.035) return plan;

  plan.tracks = (plan.tracks || []).map(track => ({
    ...track,
    notes: (track.notes || []).map(note => scaleNoteVelocity(note, gain)),
  }));

  plan.generationMeta = {
    ...(plan.generationMeta || {}),
    velocityNormalizationGain: Number(gain.toFixed(3)) as any,
  } as any;

  return plan;
}
