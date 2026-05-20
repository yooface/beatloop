import { getPool } from './connection';
import { getSubStylePreset } from '../data/style-presets';
import type { SubStyle } from '../types/composition';

interface DrumStep {
  pos: number;
  vel: number;
  prob?: number;
  ghost?: boolean;
  flam?: boolean;
}

interface DrumPatternDef {
  instrument: string;
  midiNote: number;
  gridDivision: number;
  swing: number;
  humanizeAmount: number;
  steps: DrumStep[];
  description: string;
}

// ─── Authentic Drum Patterns Per Style ─────────────────────────

const DRUM_PATTERNS: Record<SubStyle, DrumPatternDef[]> = {
  // ═══ Boom Bap Family ═══

  'jazz-hiphop': [
    {
      instrument: 'kick', midiNote: 36, gridDivision: 16, swing: 0.25, humanizeAmount: 0.08,
      description: 'Jazz-influenced kick: loose but grounded, hits on 1 and 3 with occasional pickup on 2.5',
      steps: [
        { pos: 0, vel: 95 }, { pos: 2, vel: 0, prob: 0.3, ghost: true },
        { pos: 4, vel: 0, prob: 0.5, ghost: true },
        { pos: 8, vel: 100 }, { pos: 10, vel: 0, prob: 0.4, ghost: true },
        { pos: 13, vel: 0, prob: 0.25, ghost: true },
      ],
    },
    {
      instrument: 'snare', midiNote: 38, gridDivision: 16, swing: 0.25, humanizeAmount: 0.08,
      description: 'Heavy snare on 2 and 4 with ghost notes between. Jazz-influenced rimshots optional.',
      steps: [
        { pos: 0, vel: 0, prob: 0.2 },
        { pos: 1, vel: 0, prob: 0.3, ghost: true }, { pos: 2, vel: 0, prob: 0.3, ghost: true },
        { pos: 3, vel: 0, prob: 0.4, ghost: true },
        { pos: 4, vel: 105 }, { pos: 5, vel: 0, prob: 0.35, ghost: true },
        { pos: 6, vel: 0, prob: 0.3, ghost: true }, { pos: 7, vel: 0, prob: 0.3, ghost: true },
        { pos: 8, vel: 0, prob: 0.2 },
        { pos: 9, vel: 0, prob: 0.3, ghost: true }, { pos: 10, vel: 0, prob: 0.3, ghost: true },
        { pos: 11, vel: 0, prob: 0.4, ghost: true },
        { pos: 12, vel: 105 }, { pos: 13, vel: 0, prob: 0.35, ghost: true },
        { pos: 14, vel: 0, prob: 0.3, ghost: true }, { pos: 15, vel: 0, prob: 0.4, ghost: true },
      ],
    },
    {
      instrument: 'hihat', midiNote: 42, gridDivision: 16, swing: 0.30, humanizeAmount: 0.10,
      description: 'Swung 8th notes with heavy swing. Ride cymbal (51) can substitute. Open hat (46) on beat 1 of some bars.',
      steps: [
        { pos: 0, vel: 80 }, { pos: 2, vel: 65 }, { pos: 4, vel: 75 }, { pos: 6, vel: 60 },
        { pos: 8, vel: 80 }, { pos: 10, vel: 65 }, { pos: 12, vel: 75 }, { pos: 14, vel: 60 },
      ],
    },
    {
      instrument: 'percussion', midiNote: 70, gridDivision: 16, swing: 0.20, humanizeAmount: 0.08,
      description: 'Sparse shaker/maracas. Adds texture on choruses. Very subtle.',
      steps: [
        { pos: 2, vel: 0, prob: 0.4 }, { pos: 6, vel: 0, prob: 0.4 },
        { pos: 10, vel: 0, prob: 0.4 }, { pos: 14, vel: 0, prob: 0.4 },
      ],
    },
  ],

  'lofi-hiphop': [
    {
      instrument: 'kick', midiNote: 36, gridDivision: 16, swing: 0.20, humanizeAmount: 0.10,
      description: 'Warm, dusty kick on 1 and 3. Slightly laid-back feel. Occasional double kick on beat 3.5.',
      steps: [
        { pos: 0, vel: 90 }, { pos: 1, vel: 0, prob: 0.15 },
        { pos: 6, vel: 0, prob: 0.3, ghost: true },
        { pos: 8, vel: 85 }, { pos: 10, vel: 0, prob: 0.2, ghost: true },
        { pos: 14, vel: 0, prob: 0.25, ghost: true },
      ],
    },
    {
      instrument: 'snare', midiNote: 38, gridDivision: 16, swing: 0.20, humanizeAmount: 0.12,
      description: 'Soft crack on 2 and 4. Ghost notes between backbeats at vel 25-40. Dusty, lo-fi texture.',
      steps: [
        { pos: 0, vel: 0, prob: 0.1 }, { pos: 1, vel: 0, prob: 0.2, ghost: true },
        { pos: 2, vel: 0, prob: 0.25, ghost: true }, { pos: 3, vel: 0, prob: 0.3, ghost: true },
        { pos: 4, vel: 85 }, { pos: 5, vel: 0, prob: 0.25, ghost: true },
        { pos: 6, vel: 0, prob: 0.2, ghost: true }, { pos: 7, vel: 0, prob: 0.3, ghost: true },
        { pos: 8, vel: 0, prob: 0.1 }, { pos: 9, vel: 0, prob: 0.2, ghost: true },
        { pos: 10, vel: 0, prob: 0.25, ghost: true }, { pos: 11, vel: 0, prob: 0.35, ghost: true },
        { pos: 12, vel: 85 }, { pos: 13, vel: 0, prob: 0.25, ghost: true },
        { pos: 14, vel: 0, prob: 0.2, ghost: true }, { pos: 15, vel: 0, prob: 0.3, ghost: true },
      ],
    },
    {
      instrument: 'hihat', midiNote: 42, gridDivision: 16, swing: 0.25, humanizeAmount: 0.10,
      description: 'Swung 8th notes with filtered tone. 16th note fills at end of 4-bar and 8-bar phrases.',
      steps: [
        { pos: 0, vel: 65 }, { pos: 2, vel: 55 }, { pos: 4, vel: 65 }, { pos: 6, vel: 55 },
        { pos: 8, vel: 65 }, { pos: 10, vel: 55 }, { pos: 12, vel: 65 }, { pos: 14, vel: 55 },
      ],
    },
    {
      instrument: 'percussion', midiNote: 54, gridDivision: 16, swing: 0.20, humanizeAmount: 0.10,
      description: 'Subtle vinyl crackle feel. Light shaker or tambourine on choruses.',
      steps: [
        { pos: 0, vel: 0, prob: 0.15 }, { pos: 4, vel: 0, prob: 0.15 },
        { pos: 8, vel: 0, prob: 0.15 }, { pos: 12, vel: 0, prob: 0.15 },
      ],
    },
  ],

  'east-coast': [
    {
      instrument: 'kick', midiNote: 36, gridDivision: 16, swing: 0.15, humanizeAmount: 0.05,
      description: 'Hard-hitting NY kick. Aggressive on 1 and 3, with punchy attack. Occasional 16th pickup.',
      steps: [
        { pos: 0, vel: 110 }, { pos: 1, vel: 0, prob: 0.2 },
        { pos: 4, vel: 0, prob: 0.15 }, { pos: 6, vel: 0, prob: 0.2 },
        { pos: 8, vel: 105 }, { pos: 9, vel: 0, prob: 0.3 },
        { pos: 14, vel: 0, prob: 0.2 },
      ],
    },
    {
      instrument: 'snare', midiNote: 38, gridDivision: 16, swing: 0.15, humanizeAmount: 0.05,
      description: 'Crisp, hard snare on 2 and 4. Very few ghost notes — East Coast is about power.',
      steps: [
        { pos: 0, vel: 0, prob: 0.1 }, { pos: 3, vel: 0, prob: 0.2, ghost: true },
        { pos: 4, vel: 110 }, { pos: 7, vel: 0, prob: 0.15, ghost: true },
        { pos: 8, vel: 0, prob: 0.1 }, { pos: 11, vel: 0, prob: 0.2, ghost: true },
        { pos: 12, vel: 110 }, { pos: 15, vel: 0, prob: 0.15, ghost: true },
      ],
    },
    {
      instrument: 'hihat', midiNote: 42, gridDivision: 16, swing: 0.10, humanizeAmount: 0.05,
      description: 'Straight 8th notes, aggressive. Open hat on beat 4 of bar 4 and bar 8.',
      steps: [
        { pos: 0, vel: 85 }, { pos: 2, vel: 75 }, { pos: 4, vel: 85 }, { pos: 6, vel: 75 },
        { pos: 8, vel: 85 }, { pos: 10, vel: 75 }, { pos: 12, vel: 85 }, { pos: 14, vel: 75 },
      ],
    },
    {
      instrument: 'percussion', midiNote: 37, gridDivision: 16, swing: 0.10, humanizeAmount: 0.05,
      description: 'Rimshot accents on beat 4. Sparse but impactful.',
      steps: [
        { pos: 12, vel: 0, prob: 0.4 }, { pos: 14, vel: 0, prob: 0.3 },
      ],
    },
  ],

  'new-boom-bap': [
    {
      instrument: 'kick', midiNote: 36, gridDivision: 16, swing: 0.10, humanizeAmount: 0.05,
      description: 'Clean modern boom bap kick. Defined 1 and 3 with occasional syncopation.',
      steps: [
        { pos: 0, vel: 100 }, { pos: 2, vel: 0, prob: 0.25 },
        { pos: 5, vel: 0, prob: 0.15 }, { pos: 8, vel: 95 },
        { pos: 11, vel: 0, prob: 0.2 }, { pos: 13, vel: 0, prob: 0.15 },
      ],
    },
    {
      instrument: 'snare', midiNote: 38, gridDivision: 16, swing: 0.10, humanizeAmount: 0.05,
      description: 'Tight snare on 2 and 4 with controlled ghost notes between.',
      steps: [
        { pos: 0, vel: 0, prob: 0.15 }, { pos: 1, vel: 0, prob: 0.2, ghost: true },
        { pos: 4, vel: 100 }, { pos: 5, vel: 0, prob: 0.2, ghost: true },
        { pos: 6, vel: 0, prob: 0.15, ghost: true },
        { pos: 8, vel: 0, prob: 0.15 }, { pos: 9, vel: 0, prob: 0.2, ghost: true },
        { pos: 12, vel: 100 }, { pos: 13, vel: 0, prob: 0.2, ghost: true },
        { pos: 14, vel: 0, prob: 0.15, ghost: true },
      ],
    },
    {
      instrument: 'hihat', midiNote: 42, gridDivision: 16, swing: 0.12, humanizeAmount: 0.05,
      description: '8th note hi-hats with slight swing. Clean and precise.',
      steps: [
        { pos: 0, vel: 75 }, { pos: 2, vel: 65 }, { pos: 4, vel: 75 }, { pos: 6, vel: 65 },
        { pos: 8, vel: 75 }, { pos: 10, vel: 65 }, { pos: 12, vel: 75 }, { pos: 14, vel: 65 },
      ],
    },
    {
      instrument: 'percussion', midiNote: 70, gridDivision: 16, swing: 0.10, humanizeAmount: 0.05,
      description: 'Light shaker on choruses, very subtle in verses.',
      steps: [
        { pos: 0, vel: 0, prob: 0.2 }, { pos: 2, vel: 0, prob: 0.2 },
        { pos: 8, vel: 0, prob: 0.2 }, { pos: 10, vel: 0, prob: 0.2 },
      ],
    },
  ],

  'hardcore': [
    {
      instrument: 'kick', midiNote: 36, gridDivision: 16, swing: 0.05, humanizeAmount: 0.03,
      description: 'Aggressive, distorted kick. Heavy on all downbeats. Double kicks on beat 3 common.',
      steps: [
        { pos: 0, vel: 115 }, { pos: 2, vel: 0, prob: 0.35 },
        { pos: 4, vel: 0, prob: 0.3 }, { pos: 6, vel: 0, prob: 0.25 },
        { pos: 8, vel: 110 }, { pos: 9, vel: 0, prob: 0.35 },
        { pos: 12, vel: 0, prob: 0.3 }, { pos: 14, vel: 0, prob: 0.25 },
      ],
    },
    {
      instrument: 'snare', midiNote: 38, gridDivision: 16, swing: 0.05, humanizeAmount: 0.03,
      description: 'Hard-hitting snare with rimshot blend. Powerful backbeat.',
      steps: [
        { pos: 4, vel: 115 }, { pos: 8, vel: 0, prob: 0.1 },
        { pos: 12, vel: 115 },
      ],
    },
    {
      instrument: 'hihat', midiNote: 42, gridDivision: 16, swing: 0.05, humanizeAmount: 0.03,
      description: 'Aggressive 16th note patterns. Open hat on offbeats.',
      steps: [
        { pos: 0, vel: 90 }, { pos: 1, vel: 75 }, { pos: 2, vel: 80 }, { pos: 3, vel: 75 },
        { pos: 4, vel: 85 }, { pos: 5, vel: 75 }, { pos: 6, vel: 80 }, { pos: 7, vel: 75 },
        { pos: 8, vel: 90 }, { pos: 9, vel: 75 }, { pos: 10, vel: 80 }, { pos: 11, vel: 75 },
        { pos: 12, vel: 85 }, { pos: 13, vel: 75 }, { pos: 14, vel: 80 }, { pos: 15, vel: 75 },
      ],
    },
    {
      instrument: 'percussion', midiNote: 56, gridDivision: 16, swing: 0.05, humanizeAmount: 0.03,
      description: 'Cowbell on beat 1 of every 4 bars. Aggressive energy.',
      steps: [
        { pos: 0, vel: 0, prob: 0.25 },
      ],
    },
  ],

  // ═══ Trap Family ═══

  'drill': [
    {
      instrument: 'kick', midiNote: 36, gridDivision: 16, swing: 0.05, humanizeAmount: 0.03,
      description: 'UK Drill signature kick: heavy 808 on 1, with sliding/pitch-bent kicks. Quick rolls before snare hits.',
      steps: [
        { pos: 0, vel: 127 },
        { pos: 2, vel: 0, prob: 0.5 },
        { pos: 4, vel: 0, prob: 0.3 },
        { pos: 6, vel: 0, prob: 0.4 },
        { pos: 8, vel: 127 },
        { pos: 10, vel: 0, prob: 0.6 },
        { pos: 12, vel: 0, prob: 0.5 },
        { pos: 14, vel: 0, prob: 0.7 },
      ],
    },
    {
      instrument: 'snare', midiNote: 38, gridDivision: 16, swing: 0.05, humanizeAmount: 0.03,
      description: 'Signature Drill snare on beat 3. Rapid snare rolls and fills crossing bar lines. Heavy rimshot style.',
      steps: [
        { pos: 0, vel: 0, prob: 0.15 },
        { pos: 4, vel: 0, prob: 0.1 },
        { pos: 6, vel: 0, prob: 0.3, ghost: true },
        { pos: 8, vel: 115 },
        { pos: 10, vel: 0, prob: 0.2 },
        { pos: 14, vel: 0, prob: 0.5, ghost: true },
      ],
    },
    {
      instrument: 'hihat', midiNote: 42, gridDivision: 16, swing: 0.00, humanizeAmount: 0.02,
      description: 'Ultra-fast 16th/32nd note hats. Triplet rolls. Stutter patterns. Open hat accents on offbeats.',
      steps: [
        { pos: 0, vel: 85 }, { pos: 1, vel: 70 }, { pos: 2, vel: 75 }, { pos: 3, vel: 70 },
        { pos: 4, vel: 80 }, { pos: 5, vel: 70 }, { pos: 6, vel: 75 }, { pos: 7, vel: 70 },
        { pos: 8, vel: 85 }, { pos: 9, vel: 70 }, { pos: 10, vel: 75 }, { pos: 11, vel: 70 },
        { pos: 12, vel: 80 }, { pos: 13, vel: 70 }, { pos: 14, vel: 75 }, { pos: 15, vel: 70 },
      ],
    },
    {
      instrument: 'percussion', midiNote: 37, gridDivision: 16, swing: 0.00, humanizeAmount: 0.02,
      description: 'Rimshot for additional rhythmic layer. Sparse, only on key hits.',
      steps: [
        { pos: 0, vel: 0, prob: 0.2 }, { pos: 8, vel: 0, prob: 0.3 },
      ],
    },
  ],

  'dark-trap': [
    {
      instrument: 'kick', midiNote: 36, gridDivision: 16, swing: 0.00, humanizeAmount: 0.03,
      description: 'Heavy 808 with long decay. Sparse pattern — space is key. Sub-heavy, often with distortion.',
      steps: [
        { pos: 0, vel: 127 },
        { pos: 6, vel: 0, prob: 0.5 },
        { pos: 8, vel: 0, prob: 0.6 },
        { pos: 12, vel: 0, prob: 0.4 },
        { pos: 14, vel: 0, prob: 0.7 },
      ],
    },
    {
      instrument: 'snare', midiNote: 38, gridDivision: 16, swing: 0.00, humanizeAmount: 0.03,
      description: 'Dark, reverb-heavy snare/clap on beat 3. Can be substituted with clap (39) for darker vibe.',
      steps: [
        { pos: 8, vel: 110 },
        { pos: 12, vel: 0, prob: 0.15 },
      ],
    },
    {
      instrument: 'hihat', midiNote: 42, gridDivision: 16, swing: 0.00, humanizeAmount: 0.03,
      description: 'Machine-gun 16th notes, often with velocity ramps. Triplet fills before beat 1.',
      steps: [
        { pos: 0, vel: 75 }, { pos: 1, vel: 60 }, { pos: 2, vel: 55 }, { pos: 3, vel: 60 },
        { pos: 4, vel: 70 }, { pos: 5, vel: 60 }, { pos: 6, vel: 55 }, { pos: 7, vel: 60 },
        { pos: 8, vel: 75 }, { pos: 9, vel: 60 }, { pos: 10, vel: 55 }, { pos: 11, vel: 60 },
        { pos: 12, vel: 70 }, { pos: 13, vel: 60 }, { pos: 14, vel: 55 }, { pos: 15, vel: 65 },
      ],
    },
    {
      instrument: 'percussion', midiNote: 49, gridDivision: 16, swing: 0.00, humanizeAmount: 0.03,
      description: 'Crash cymbal on beat 1 of new sections. Very sparse.',
      steps: [
        { pos: 0, vel: 0, prob: 0.1 },
      ],
    },
  ],

  'rage': [
    {
      instrument: 'kick', midiNote: 36, gridDivision: 16, swing: 0.00, humanizeAmount: 0.02,
      description: 'Distorted 808 kick, heavy and prominent. Power on every downbeat with 16th note rolls.',
      steps: [
        { pos: 0, vel: 127 }, { pos: 1, vel: 0, prob: 0.3 },
        { pos: 4, vel: 127 }, { pos: 6, vel: 0, prob: 0.5 },
        { pos: 8, vel: 127 }, { pos: 9, vel: 0, prob: 0.4 },
        { pos: 12, vel: 127 }, { pos: 14, vel: 0, prob: 0.6 },
      ],
    },
    {
      instrument: 'snare', midiNote: 38, gridDivision: 16, swing: 0.00, humanizeAmount: 0.02,
      description: 'Loud, distorted clap/snare hybrid on beat 3. Aggressive rimshots on fills.',
      steps: [
        { pos: 8, vel: 120 },
        { pos: 12, vel: 0, prob: 0.2 },
      ],
    },
    {
      instrument: 'hihat', midiNote: 42, gridDivision: 16, swing: 0.00, humanizeAmount: 0.02,
      description: 'Insane 16th/32nd note speed. Velocity automation for dynamics. Open hat rolls.',
      steps: [
        { pos: 0, vel: 80 }, { pos: 1, vel: 65 }, { pos: 2, vel: 70 }, { pos: 3, vel: 65 },
        { pos: 4, vel: 75 }, { pos: 5, vel: 65 }, { pos: 6, vel: 70 }, { pos: 7, vel: 65 },
        { pos: 8, vel: 80 }, { pos: 9, vel: 65 }, { pos: 10, vel: 70 }, { pos: 11, vel: 65 },
        { pos: 12, vel: 75 }, { pos: 13, vel: 65 }, { pos: 14, vel: 70 }, { pos: 15, vel: 65 },
      ],
    },
    {
      instrument: 'percussion', midiNote: 49, gridDivision: 16, swing: 0.00, humanizeAmount: 0.02,
      description: 'Crash on beat 1 of every 8 bars. Impact-heavy.',
      steps: [
        { pos: 0, vel: 0, prob: 0.12 },
      ],
    },
  ],

  'emo-rap': [
    {
      instrument: 'kick', midiNote: 36, gridDivision: 16, swing: 0.05, humanizeAmount: 0.05,
      description: 'Emotional 808 patterns. Melodic kick with pitch bends. More melodic than aggressive.',
      steps: [
        { pos: 0, vel: 100 }, { pos: 3, vel: 0, prob: 0.3 },
        { pos: 6, vel: 0, prob: 0.4 },
        { pos: 8, vel: 0, prob: 0.5 }, { pos: 10, vel: 0, prob: 0.3 },
        { pos: 12, vel: 0, prob: 0.4 }, { pos: 15, vel: 0, prob: 0.5 },
      ],
    },
    {
      instrument: 'snare', midiNote: 38, gridDivision: 16, swing: 0.05, humanizeAmount: 0.05,
      description: 'Emotional snare/clap on beat 3. Can be layered with finger snaps.',
      steps: [
        { pos: 8, vel: 100 },
        { pos: 12, vel: 0, prob: 0.3 },
      ],
    },
    {
      instrument: 'hihat', midiNote: 42, gridDivision: 16, swing: 0.10, humanizeAmount: 0.06,
      description: 'Slightly swung hi-hats with melodic velocity patterns. Open hat for accents.',
      steps: [
        { pos: 0, vel: 70 }, { pos: 2, vel: 60 }, { pos: 4, vel: 65 }, { pos: 6, vel: 55 },
        { pos: 8, vel: 70 }, { pos: 10, vel: 60 }, { pos: 12, vel: 65 }, { pos: 14, vel: 55 },
      ],
    },
    {
      instrument: 'percussion', midiNote: 70, gridDivision: 16, swing: 0.10, humanizeAmount: 0.06,
      description: 'Subtle shaker in emotional sections. Very light.',
      steps: [
        { pos: 2, vel: 0, prob: 0.2 }, { pos: 10, vel: 0, prob: 0.2 },
      ],
    },
  ],

  'cloud-rap': [
    {
      instrument: 'kick', midiNote: 36, gridDivision: 16, swing: 0.05, humanizeAmount: 0.08,
      description: 'Washed-out, reverb-heavy 808. Slow attack, ambient decay. Sparse placement.',
      steps: [
        { pos: 0, vel: 90 }, { pos: 4, vel: 0, prob: 0.25 },
        { pos: 8, vel: 0, prob: 0.4 },
        { pos: 12, vel: 0, prob: 0.3 },
      ],
    },
    {
      instrument: 'snare', midiNote: 38, gridDivision: 16, swing: 0.05, humanizeAmount: 0.08,
      description: 'Soft, ambient snare. Heavy reverb. Often delayed or double-hit.',
      steps: [
        { pos: 4, vel: 0, prob: 0.3 },
        { pos: 8, vel: 85 },
        { pos: 12, vel: 0, prob: 0.25 },
      ],
    },
    {
      instrument: 'hihat', midiNote: 42, gridDivision: 16, swing: 0.10, humanizeAmount: 0.08,
      description: 'Filtered, lo-fi hats. Sparse, with reverb. Not the driving element.',
      steps: [
        { pos: 0, vel: 55 }, { pos: 4, vel: 50 }, { pos: 8, vel: 55 }, { pos: 12, vel: 50 },
      ],
    },
    {
      instrument: 'percussion', midiNote: 54, gridDivision: 16, swing: 0.10, humanizeAmount: 0.08,
      description: 'Ambient textures. Tambourine swells. Very atmospheric.',
      steps: [
        { pos: 0, vel: 0, prob: 0.1 }, { pos: 2, vel: 0, prob: 0.1 },
      ],
    },
  ],

  'memphis': [
    {
      instrument: 'kick', midiNote: 36, gridDivision: 16, swing: 0.00, humanizeAmount: 0.02,
      description: 'Old school Memphis 808 pattern. Repetitive, hypnotic. Heavy on beat 1 with rolling 16ths.',
      steps: [
        { pos: 0, vel: 127 }, { pos: 2, vel: 0, prob: 0.4 },
        { pos: 4, vel: 0, prob: 0.5 }, { pos: 6, vel: 0, prob: 0.3 },
        { pos: 8, vel: 127 }, { pos: 10, vel: 0, prob: 0.5 },
        { pos: 12, vel: 0, prob: 0.4 }, { pos: 14, vel: 0, prob: 0.4 },
      ],
    },
    {
      instrument: 'snare', midiNote: 38, gridDivision: 16, swing: 0.00, humanizeAmount: 0.02,
      description: 'Crunchy clap (39) or snare on beat 3. Fast 32nd rolls common in fills.',
      steps: [
        { pos: 8, vel: 115 },
        { pos: 14, vel: 0, prob: 0.3 },
      ],
    },
    {
      instrument: 'hihat', midiNote: 42, gridDivision: 16, swing: 0.00, humanizeAmount: 0.02,
      description: 'Sharp, crisp hi-hats. 16th note straight pattern. Triplet rolls.',
      steps: [
        { pos: 0, vel: 85 }, { pos: 1, vel: 70 }, { pos: 2, vel: 80 }, { pos: 3, vel: 70 },
        { pos: 4, vel: 85 }, { pos: 5, vel: 70 }, { pos: 6, vel: 80 }, { pos: 7, vel: 70 },
        { pos: 8, vel: 85 }, { pos: 9, vel: 70 }, { pos: 10, vel: 80 }, { pos: 11, vel: 70 },
        { pos: 12, vel: 85 }, { pos: 13, vel: 70 }, { pos: 14, vel: 80 }, { pos: 15, vel: 70 },
      ],
    },
    {
      instrument: 'percussion', midiNote: 56, gridDivision: 16, swing: 0.00, humanizeAmount: 0.02,
      description: 'Cowbell on beat 1 of every 2 bars. Memphis signature.',
      steps: [
        { pos: 0, vel: 0, prob: 0.5 },
      ],
    },
  ],

  'plugg': [
    {
      instrument: 'kick', midiNote: 36, gridDivision: 16, swing: 0.05, humanizeAmount: 0.05,
      description: 'Bouncy, elastic 808. Lighter touch than drill. Syncopated placements with space.',
      steps: [
        { pos: 0, vel: 100 }, { pos: 3, vel: 0, prob: 0.35 },
        { pos: 6, vel: 0, prob: 0.4 },
        { pos: 8, vel: 95 }, { pos: 11, vel: 0, prob: 0.3 },
        { pos: 14, vel: 0, prob: 0.5 },
      ],
    },
    {
      instrument: 'snare', midiNote: 38, gridDivision: 16, swing: 0.05, humanizeAmount: 0.05,
      description: 'Clean snare or rim click. Light, bouncy. On beat 3. Can use rim (37) for verses.',
      steps: [
        { pos: 8, vel: 95 },
        { pos: 12, vel: 0, prob: 0.2 },
      ],
    },
    {
      instrument: 'hihat', midiNote: 42, gridDivision: 16, swing: 0.10, humanizeAmount: 0.05,
      description: 'Light, airy hi-hats. Slight swing. Open hat accents on offbeats.',
      steps: [
        { pos: 0, vel: 65 }, { pos: 2, vel: 55 }, { pos: 4, vel: 60 }, { pos: 6, vel: 50 },
        { pos: 8, vel: 65 }, { pos: 10, vel: 55 }, { pos: 12, vel: 60 }, { pos: 14, vel: 50 },
      ],
    },
    {
      instrument: 'percussion', midiNote: 39, gridDivision: 16, swing: 0.10, humanizeAmount: 0.05,
      description: 'Finger snaps or light clap for texture. Very subtle.',
      steps: [
        { pos: 4, vel: 0, prob: 0.15 }, { pos: 12, vel: 0, prob: 0.15 },
      ],
    },
  ],

  'melodic-rap': [
    {
      instrument: 'kick', midiNote: 36, gridDivision: 16, swing: 0.05, humanizeAmount: 0.04,
      description: 'Melodic trap kick. Supports the song, doesn\'t dominate. Sparse, clean.',
      steps: [
        { pos: 0, vel: 100 }, { pos: 3, vel: 0, prob: 0.3 },
        { pos: 6, vel: 0, prob: 0.4 },
        { pos: 8, vel: 0, prob: 0.5 }, { pos: 11, vel: 0, prob: 0.3 },
        { pos: 14, vel: 0, prob: 0.5 },
      ],
    },
    {
      instrument: 'snare', midiNote: 38, gridDivision: 16, swing: 0.05, humanizeAmount: 0.04,
      description: 'Punchy snare/clap on beat 3. Supports the vocal. Can use multiple clap layers.',
      steps: [
        { pos: 8, vel: 105 },
        { pos: 12, vel: 0, prob: 0.25 },
      ],
    },
    {
      instrument: 'hihat', midiNote: 42, gridDivision: 16, swing: 0.08, humanizeAmount: 0.04,
      description: 'Melodic hi-hat patterns with velocity variations. Triplet accents.',
      steps: [
        { pos: 0, vel: 70 }, { pos: 2, vel: 60 }, { pos: 4, vel: 65 }, { pos: 6, vel: 55 },
        { pos: 8, vel: 70 }, { pos: 10, vel: 60 }, { pos: 12, vel: 65 }, { pos: 14, vel: 55 },
      ],
    },
    {
      instrument: 'percussion', midiNote: 70, gridDivision: 16, swing: 0.08, humanizeAmount: 0.04,
      description: 'Subtle shaker or cabasa for groove texture.',
      steps: [
        { pos: 2, vel: 0, prob: 0.25 }, { pos: 6, vel: 0, prob: 0.25 },
        { pos: 10, vel: 0, prob: 0.25 }, { pos: 14, vel: 0, prob: 0.25 },
      ],
    },
  ],

  'pop-trap': [
    {
      instrument: 'kick', midiNote: 36, gridDivision: 16, swing: 0.05, humanizeAmount: 0.03,
      description: 'Clean, polished 808. Radio-friendly. Defined hits with space for vocals.',
      steps: [
        { pos: 0, vel: 105 }, { pos: 6, vel: 0, prob: 0.4 },
        { pos: 8, vel: 0, prob: 0.3 },
        { pos: 12, vel: 0, prob: 0.35 }, { pos: 15, vel: 0, prob: 0.3 },
      ],
    },
    {
      instrument: 'snare', midiNote: 38, gridDivision: 16, swing: 0.05, humanizeAmount: 0.03,
      description: 'Bright, punchy clap (39) on beat 3. Radio mix. Can layer with finger snap (70).',
      steps: [
        { pos: 8, vel: 110 },
        { pos: 12, vel: 0, prob: 0.15 },
      ],
    },
    {
      instrument: 'hihat', midiNote: 42, gridDivision: 16, swing: 0.05, humanizeAmount: 0.03,
      description: 'Crisp 8th notes with occasional 16th fills at end of phrases.',
      steps: [
        { pos: 0, vel: 75 }, { pos: 2, vel: 65 }, { pos: 4, vel: 75 }, { pos: 6, vel: 65 },
        { pos: 8, vel: 75 }, { pos: 10, vel: 65 }, { pos: 12, vel: 75 }, { pos: 14, vel: 65 },
      ],
    },
    {
      instrument: 'percussion', midiNote: 54, gridDivision: 16, swing: 0.05, humanizeAmount: 0.03,
      description: 'Tambourine on choruses. Clean, radio-ready.',
      steps: [
        { pos: 0, vel: 0, prob: 0.2 }, { pos: 8, vel: 0, prob: 0.2 },
      ],
    },
  ],
};

// ─── Default Prompt Templates ─────────────────────────────────

const DEFAULT_SYSTEM_PROMPT = `You are BeatInspiration-MIDI, a professional hip-hop beat producer. Output ONLY valid JSON.

## Your Job
Compose a complete beat with ALL of these elements:
- Chord progression + chords track (pads, keys, or synth chords)
- Melody track (lead melodic line)
- Bass track (following the harmony)
- Pad/FX layer (ambient texture, if the style calls for it)
- Drum tracks: kick, snare, hihat (MANDATORY), plus optional clap/percussion

The "Style Knowledge" section below defines the genre-specific character.
Use it as your primary creative guide — NOT generic jazz harmony.

## Drum Tracks (IMPORTANT)
You MUST include these drum tracks in every beat: kick, snare, hihat.
Optionally add: clap, percussion, drumKit.
Each drum track uses its instrument name as the "type" field, midiChannel: 9, and exactly
ONE placeholder note (the MIDI compiler replaces it with authentic patterns):
  { "beat": 0, "duration": 0.25, "midiNote": <GM note from template>, "velocity": 1 }
Example drum track: { "name": "Kick", "type": "kick", "midiChannel": 9, "notes": [...] }

## Arrangement Arc (IMPORTANT)
Even a short loop needs shape. Build a 3-phase arc across the bars:
- Opening (bars 1-2): Introduce the core texture. Pads wash in, melody is sparse or absent.
- Development (bars 3 to N-2): Full texture. Melody active, bass locked in, drums full.
- Turnaround (last 2 bars): Pull back slightly — filter sweep, drop one element, or add a fill
  — so the loop feels alive when it repeats. The last bar should resolve naturally.

## MIDI Technical Constraints
- PPQ: 480 (fixed)
- Note ranges: melody C4-G6, bass C1-C3, chords C2-C5
- Velocity: 60-80 inner voices, 80-100 leads, 25-40 ghost notes
- Drum channel: 9 for ALL drum/percussion. Melodic channels: 0-8 and 10-15
- Common durations: 0.25(16th), 0.5(8th), 0.75(dotted 8th), 1.0(quarter), 1.5(dotted quarter), 2.0(half), 4.0(whole)
- Beat 0.0 = bar 1 downbeat

## GM Instruments Reference (128-program palette — pick based on style character)

Piano/Keys: 0(Acoustic Grand), 1(Bright Acoustic), 2(Electric Grand), 3(Honky-Tonk),
  4(Electric Piano 1/Wurlitzer), 5(Electric Piano 2/Rhodes), 6(Harpsichord), 7(Clavinet),
  8(Celesta), 11(Music Box/Vibraphone)

Chromatic Percussion: 9(Glockenspiel), 10(Music Box), 12(Marimba), 13(Xylophone),
  14(Tubular Bells), 15(Dulcimer)

Organ: 16(Hammond/Drawbar), 17(Percussive Organ), 18(Rock Organ), 19(Church Organ),
  20(Reed Organ), 21(Accordion), 23(Tango Accordion)

Guitar: 24(Nylon Acoustic), 25(Steel Acoustic), 26(Jazz Electric), 27(Clean Electric),
  28(Muted Electric), 29(Overdrive), 30(Distortion), 31(Harmonics)

Bass: 32(Acoustic Bass), 33(Finger Bass), 34(Pick Bass), 35(Fretless),
  36(Slap Bass 1), 37(Slap Bass 2), 38(Synth Bass 1), 39(Synth Bass 2),
  40(808-style Sub Bass)

Strings/Orchestral: 48(String Ensemble 1), 49(String Ensemble 2), 50(Synth Strings 1),
  51(Synth Strings 2), 52(Choir Aahs), 53(Voice Oohs), 54(Synth Voice),
  55(Orchestra Hit), 56(Trumpet), 57(Trombone), 58(Tuba), 61(French Horn),
  65(Soprano Sax), 66(Alto Sax), 67(Tenor Sax), 71(Clarinet), 73(Flute),
  75(Pan Flute/Shakuhachi), 76(Blown Bottle)

Synth Lead: 80(Lead 1 Square), 81(Lead 2 Sawtooth), 82(Lead 3 Calliope),
  83(Lead 4 Chiff), 84(Lead 5 Charang), 85(Lead 6 Voice), 87(Lead 8 Bass+Lead)

Synth Pad: 88(Pad 1 New Age), 89(Pad 2 Warm), 90(Pad 3 Polysynth),
  91(Pad 4 Choir), 92(Pad 5 Bowed/Glass), 94(Pad 7 Halo), 95(Pad 8 Sweep)

Synth FX: 96(FX 1 Rain), 97(FX 2 Soundtrack), 98(FX 3 Crystal),
  99(FX 4 Atmosphere), 100(FX 5 Brightness)

Ethnic/World: 104(Sitar), 105(Banjo), 106(Shamisen), 107(Koto),
  108(Kalimba), 111(Fiddle), 115(Steel Drums), 116(Woodblock)

Percussive: 8(Clav), 112(Tinkle Bell), 113(Agogo), 114(Taiko Drum),
  117(Melodic Tom), 118(Synth Drum), 119(Reverse Cymbal)

IMPORTANT: Choose program numbers based on the Style Knowledge's character, not a fixed set.
Cloud Rap → favor airy pads(89/90/99), soft keys(5), flute(75), atmospheric FX
Dark Trap → favor saw leads(81), deep bass(38/39), dark pads(91/92)
Boom Bap → favor electric piano(4/5), acoustic bass(32/33), brass(56/57), strings(48/49)
Let the instrument_guidance in Style Knowledge override this reference when present.

## CC Controllers
CC7: Volume | CC10: Pan(0=L,64=C,127=R) | CC64: Sustain(≥64=on)
CC74: Filter Cutoff — automate for sweeps, build-ups, and texture shifts
CC91: Reverb Send — match the style: ambient/cloudy styles 80-100, tight/aggressive 30-50, classic boom-bap 40-60

## Output Rules
1. Output ONLY JSON. No markdown fences, no text.
2. Structure: { "meta":{...}, "chordProgression":[...], "tracks":[...], "usageGuide":{...} }
3. Note: { "beat": number, "duration": number, "midiNote": integer, "velocity": 1-127 }
4. Beats monotonically non-decreasing per track.
5. chordProgression: [{ "bar": integer, "chord": string, "beats": number }]
6. Track "type" MUST be one of: chords, melody, counterMelody, bass, pad, fx,
   kick, snare, clap, hihat, percussion, drumKit, riser, oneShot.
7. Melodic tracks (chords/melody/bass/pad/fx) MUST have program + programName.
   Drum tracks (kick/snare/clap/hihat/percussion/drumKit) use midiChannel=9, no program.
8. Track "name" in English: "Chords - Rhodes EP", "Kick", "Snare"
9. meta: { "bpm":N, "key":"...", "timeSignature":{"numerator":4,"denominator":4},
   "style":"...", "subStyle":"...", "bars":N, "ppq":480 }
10. usageGuide.perTrack: [{ "trackName":"...", "midiChannel":N, "instrument":"...",
    "suggestedVST":"...", "mixNotes":"..." }] — Chinese content, English plugin/DAW names
11. usageGuide.overallNotes: string with overall production advice in Chinese
12. Close ALL brackets. The JSON must be COMPLETE.`;

const DEFAULT_USER_PROMPT = `Compose a {{bars}}-bar {{subStyle}} ({{parentStyle}}) beat.
Key: {{key}}  BPM: {{bpm}}  Time: 4/4

Follow the Style Knowledge above for harmonic, melodic, bass, and drum character.
Follow the Arrangement Arc (opening → development → turnaround).
Use CC74 (filter) and CC91 (reverb) to add movement and texture.

Output JSON only. No markdown.`;

// ─── Reference Data ───────────────────────────────────────────

const INSTRUMENT_TYPES: { name: string; category: string }[] = [
  // Drums
  { name: 'Kick', category: 'drums' },
  { name: 'Snare', category: 'drums' },
  { name: 'Clap', category: 'drums' },
  { name: 'Hi-hat Closed', category: 'drums' },
  { name: 'Hi-hat Open', category: 'drums' },
  { name: 'Ride Cymbal', category: 'drums' },
  { name: 'Crash Cymbal', category: 'drums' },
  { name: 'Rimshot', category: 'drums' },
  { name: 'Cowbell', category: 'drums' },
  { name: 'Tambourine', category: 'drums' },
  { name: 'Shaker', category: 'drums' },
  { name: 'Tom Hi', category: 'drums' },
  { name: 'Tom Mid', category: 'drums' },
  { name: 'Tom Low', category: 'drums' },
  // Melodic
  { name: 'Acoustic Piano', category: 'melodic' },
  { name: 'Electric Piano', category: 'melodic' },
  { name: 'Rhodes', category: 'melodic' },
  { name: 'Nylon Guitar', category: 'melodic' },
  { name: 'Clean Guitar', category: 'melodic' },
  { name: 'Saw Lead', category: 'melodic' },
  { name: 'Square Lead', category: 'melodic' },
  { name: 'Pan Flute', category: 'melodic' },
  { name: 'Trumpet', category: 'melodic' },
  { name: 'Violin', category: 'melodic' },
  { name: 'Pluck Synth', category: 'melodic' },
  { name: 'Bell', category: 'melodic' },
  { name: 'Synth Bass 1', category: 'melodic' },
  { name: 'Synth Bass 2', category: 'melodic' },
  { name: 'Acoustic Bass', category: 'melodic' },
  { name: 'Finger Bass', category: 'melodic' },
  { name: '808 Bass', category: 'melodic' },
  { name: 'Warm Pad', category: 'melodic' },
  { name: 'Strings', category: 'melodic' },
  { name: 'Choir', category: 'melodic' },
  { name: 'Polysynth Pad', category: 'melodic' },
  { name: 'Riser', category: 'melodic' },
  { name: 'Downlifter', category: 'melodic' },
  { name: 'Electric Guitar', category: 'melodic' },
];

const SAMPLE_KITS: { name: string; description: string; samples: Record<string, string> }[] = [
  {
    name: 'Roland TR-808',
    description: '经典 808 鼓机音色——Hip-Hop / Trap 标配',
    samples: {
      kick: '/samples/808-kick.wav',
      snare: '/samples/808-snare.wav',
      clap: '/samples/808-clap.wav',
      hihat: '/samples/808-hh-closed.wav',
      oh: '/samples/808-hh-open.wav',
      crash: '/samples/808-cymbal.wav',
      percussion: '/samples/808-rim.wav',
    },
  },
  {
    name: 'Roland TR-909',
    description: '909 鼓机——电子/House 风格 Punch 感',
    samples: {
      kick: '/samples/909-kick.wav',
      snare: '/samples/909-snare.wav',
      clap: '/samples/909-clap.wav',
      hihat: '/samples/909-hh-closed.wav',
      oh: '/samples/909-hh-open.wav',
      crash: '/samples/909-cymbal.wav',
      percussion: '/samples/909-rim.wav',
    },
  },
  {
    name: 'Lofi / Dusty',
    description: '低保真尘土感——Lo-Fi HipHop 首选',
    samples: {
      kick: '/samples/lofi-kick.wav',
      snare: '/samples/lofi-snare.wav',
      clap: '/samples/lofi-clap.wav',
      hihat: '/samples/lofi-hh-closed.wav',
      oh: '/samples/lofi-hh-open.wav',
      crash: '/samples/lofi-cymbal.wav',
      percussion: '/samples/lofi-perc.wav',
    },
  },
];

async function seedInstrumentTypes(conn: any) {
  await conn.query(
    `CREATE TABLE IF NOT EXISTS instrument_types (
      id INT AUTO_INCREMENT PRIMARY KEY,
      name VARCHAR(32) NOT NULL,
      category VARCHAR(16) NOT NULL DEFAULT 'melodic',
      is_active TINYINT DEFAULT 1
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,
  );
  for (const t of INSTRUMENT_TYPES) {
    await conn.query(
      `INSERT INTO instrument_types (name, category) VALUES (?, ?)
       ON DUPLICATE KEY UPDATE category = VALUES(category)`,
      [t.name, t.category],
    );
  }
}

async function ensureOneShotsTable(conn: any) {
  await conn.query(
    `CREATE TABLE IF NOT EXISTS one_shots (
      id INT AUTO_INCREMENT PRIMARY KEY,
      name VARCHAR(64) NOT NULL,
      instrument_type VARCHAR(16) NOT NULL,
      role VARCHAR(16) DEFAULT NULL,
      file_path VARCHAR(255) NOT NULL,
      key_root VARCHAR(8) DEFAULT 'C',
      key_root_midi INT DEFAULT 60,
      is_default TINYINT DEFAULT 0,
      description TEXT,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,
  );
}

async function ensurePromptVersionsTable(conn: any) {
  await conn.query(
    `CREATE TABLE IF NOT EXISTS prompt_versions (
      id INT AUTO_INCREMENT PRIMARY KEY,
      prompt_id VARCHAR(32) NOT NULL,
      version INT NOT NULL,
      content TEXT NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_prompt_version (prompt_id, version DESC)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,
  );
}

async function ensureStyleInstrumentsTable(conn: any) {
  await conn.query(
    `CREATE TABLE IF NOT EXISTS style_instruments (
      style_id VARCHAR(32) NOT NULL,
      role VARCHAR(16) NOT NULL,
      one_shot_id INT NOT NULL,
      PRIMARY KEY (style_id, role)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,
  );
}

async function seedSampleKits(conn: any) {
  await conn.query(
    `CREATE TABLE IF NOT EXISTS sample_kits (
      id INT AUTO_INCREMENT PRIMARY KEY,
      name VARCHAR(64) NOT NULL,
      description TEXT,
      samples JSON NOT NULL,
      is_active TINYINT DEFAULT 1,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,
  );
  for (const k of SAMPLE_KITS) {
    await conn.query(
      `INSERT INTO sample_kits (name, description, samples) VALUES (?, ?, ?)
       ON DUPLICATE KEY UPDATE description = VALUES(description), samples = VALUES(samples)`,
      [k.name, k.description, JSON.stringify(k.samples)],
    );
  }
}

// ─── Seed Function ────────────────────────────────────────────

export async function seedDatabase(): Promise<void> {
  const pool = getPool();
  const conn = await pool.getConnection();

  try {
    // Check if already seeded
    const [rows] = await conn.query('SELECT COUNT(*) as cnt FROM style_presets');
    const alreadySeeded = (rows as any)[0].cnt > 0;

    if (alreadySeeded) {
      // Always update prompt templates to the latest version
      await conn.query(
        `INSERT INTO prompt_templates (id, name, content, version, is_active)
         VALUES ('system', 'System Prompt', ?, 1, 1)
         ON DUPLICATE KEY UPDATE content = VALUES(content), version = version + 1`,
        [DEFAULT_SYSTEM_PROMPT],
      );
      await conn.query(
        `INSERT INTO prompt_templates (id, name, content, version, is_active)
         VALUES ('user', 'User Prompt', ?, 1, 1)
         ON DUPLICATE KEY UPDATE content = VALUES(content), version = version + 1`,
        [DEFAULT_USER_PROMPT],
      );
      // Ensure reference data is up-to-date
      await ensurePromptVersionsTable(conn);
      await ensureOneShotsTable(conn);
      await ensureStyleInstrumentsTable(conn);
      await seedInstrumentTypes(conn);
      await seedSampleKits(conn);
      console.log('[Seed] Prompt templates & reference data updated.');
      return;
    }

    console.log('[Seed] Seeding database...');

    // 1. Insert style presets
    const styleIds: SubStyle[] = [
      'jazz-hiphop', 'lofi-hiphop', 'east-coast', 'new-boom-bap', 'hardcore',
      'drill', 'dark-trap', 'rage', 'emo-rap', 'cloud-rap',
      'memphis', 'plugg', 'melodic-rap', 'pop-trap',
    ];

    for (const id of styleIds) {
      const preset = getSubStylePreset(id);
      if (!preset) { console.log(`[Seed] Warning: no preset found for ${id}`); continue; }

      await conn.query(
        `INSERT INTO style_presets (id, name, parent_style, description, bpm_default, bpm_min, bpm_max,
         recommended_keys, swing, time_signature, harmonic_character, melodic_character, bass_character,
         drum_character, common_progressions, production_notes, instrument_guidance)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          id,
          preset.name,
          preset.parentStyle,
          preset.description,
          preset.bpm.default,
          preset.bpm.range[0],
          preset.bpm.range[1],
          JSON.stringify(preset.keys),
          preset.swing,
          `${preset.timeSignature.numerator}/${preset.timeSignature.denominator}`,
          preset.harmonicCharacter.join('\n'),
          preset.melodicCharacter.join('\n'),
          preset.bassCharacter.join('\n'),
          preset.drumCharacter.join('\n'),
          JSON.stringify(preset.commonProgressions),
          preset.productionNotes.join('\n'),
          preset.instrumentGuidance || '',
        ],
      );

      // 2. Insert drum templates
      const patterns = DRUM_PATTERNS[id];
      if (patterns) {
        for (const pat of patterns) {
          await conn.query(
            `INSERT INTO drum_templates (style_id, instrument, midi_note, grid_division, swing, humanize_amount, steps, description)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
            [id, pat.instrument, pat.midiNote, pat.gridDivision, pat.swing, pat.humanizeAmount,
             JSON.stringify(pat.steps), pat.description],
          );
        }
      }

      // 3. Insert instrument presets
      for (let i = 0; i < preset.recommendedInstruments.chords.length; i++) {
        // We store GM name strings, not program numbers here. In a real implementation,
        // we'd resolve them from gm-instruments.ts. For now, store name as reference.
        await conn.query(
          `INSERT INTO instrument_presets (style_id, role, gm_program, gm_name, priority)
           VALUES (?, 'chords', 0, ?, ?)`,
          [id, preset.recommendedInstruments.chords[i], i],
        );
      }
      for (let i = 0; i < preset.recommendedInstruments.melody.length; i++) {
        await conn.query(
          `INSERT INTO instrument_presets (style_id, role, gm_program, gm_name, priority)
           VALUES (?, 'melody', 0, ?, ?)`,
          [id, preset.recommendedInstruments.melody[i], i],
        );
      }
      for (let i = 0; i < preset.recommendedInstruments.bass.length; i++) {
        await conn.query(
          `INSERT INTO instrument_presets (style_id, role, gm_program, gm_name, priority)
           VALUES (?, 'bass', 0, ?, ?)`,
          [id, preset.recommendedInstruments.bass[i], i],
        );
      }
      for (let i = 0; i < preset.recommendedInstruments.pads.length; i++) {
        await conn.query(
          `INSERT INTO instrument_presets (style_id, role, gm_program, gm_name, priority)
           VALUES (?, 'pad', 0, ?, ?)`,
          [id, preset.recommendedInstruments.pads[i], i],
        );
      }
    }

    // 4. Insert prompt templates
    await conn.query(
      `INSERT INTO prompt_templates (id, name, content, version, is_active)
       VALUES ('system', 'System Prompt', ?, 1, 1)
       ON DUPLICATE KEY UPDATE content = VALUES(content)`,
      [DEFAULT_SYSTEM_PROMPT],
    );
    await conn.query(
      `INSERT INTO prompt_templates (id, name, content, version, is_active)
       VALUES ('user', 'User Prompt', ?, 1, 1)
       ON DUPLICATE KEY UPDATE content = VALUES(content)`,
      [DEFAULT_USER_PROMPT],
    );

    // 5. Create auxiliary tables
    await ensurePromptVersionsTable(conn);
    await ensureOneShotsTable(conn);
    await ensureStyleInstrumentsTable(conn);
    await seedInstrumentTypes(conn);
    await seedSampleKits(conn);

    console.log(`[Seed] Seeded ${styleIds.length} style presets with drum templates.`);
  } finally {
    conn.release();
  }
}
