import { getPool } from './connection';
import { getSubStylePreset } from '../data/style-presets';
import type { SubStyle } from 'shared';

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

// ─── Seed Function ────────────────────────────────────────────

export async function seedDatabase(): Promise<void> {
  const pool = getPool();
  const conn = await pool.getConnection();

  try {
    // Check if already seeded
    const [rows] = await conn.query('SELECT COUNT(*) as cnt FROM style_presets');
    if ((rows as any)[0].cnt > 0) {
      console.log('[Seed] Database already seeded, skipping.');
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

    console.log(`[Seed] Seeded ${styleIds.length} style presets with drum templates.`);
  } finally {
    conn.release();
  }
}
