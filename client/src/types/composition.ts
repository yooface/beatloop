// Composition Plan types — the canonical contract between AI, server, and client

export type StyleCategory = 'boom-bap' | 'trap';

export type SubStyle =
  // Boom Bap family
  | 'jazz-hiphop' | 'lofi-hiphop' | 'east-coast' | 'new-boom-bap' | 'hardcore'
  // Trap family
  | 'dark-trap' | 'drill' | 'emo-rap' | 'cloud-rap' | 'memphis' | 'rage'
  | 'plugg' | 'melodic-rap' | 'pop-trap';

export type TrackType =
  | 'chords' | 'melody' | 'counterMelody' | 'bass' | 'pad' | 'fx'
  | 'kick' | 'snare' | 'clap' | 'hihat' | 'percussion' | 'drumKit'
  | 'riser' | 'oneShot';

export type AIProvider = 'claude' | 'openai' | 'compatible';

export interface TimeSignature {
  numerator: number;
  denominator: number;
}

export interface CompositionMeta {
  style: StyleCategory;
  subStyle: SubStyle;
  bpm: number;
  key: string;
  timeSignature: TimeSignature;
  bars: number;
  ppq: number;    // fixed 480
  swing: number;   // 0.0 to 1.0
}

export interface ChordEntry {
  bar: number;
  chord: string;
  beats: number;
  voicing?: number[];
}

export interface NoteEvent {
  beat: number;
  duration: number;
  midiNote: number;
  velocity: number;
}

export interface ControlChangeEvent {
  beat: number;
  controller: number;
  value: number;
}

export interface PitchBendEvent {
  beat: number;
  value: number;
}

export interface CompositionTrack {
  name: string;
  type: TrackType;
  midiChannel: number;
  program?: number;
  programName?: string;
  controlChanges?: ControlChangeEvent[];
  pitchBends?: PitchBendEvent[];
  notes: NoteEvent[];
}

export interface PerTrackGuide {
  trackName: string;
  midiChannel: number;
  instrument: string;
  suggestedVST: string;
  mixNotes?: string;
}

export interface UsageGuide {
  perTrack: PerTrackGuide[];
  overallNotes: string;
}

export interface CompositionPlan {
  meta: CompositionMeta;
  chordProgression: ChordEntry[];
  tracks: CompositionTrack[];
  usageGuide: UsageGuide;
}

// Generation request (client → server)

export interface GenerationRequest {
  style: StyleCategory;
  subStyle: SubStyle;
  key: string;
  bpm: number;
  bars: number;
  provider: AIProvider;
  apiKey: string;
  model?: string;
  customEndpoint?: string;
}

export interface GenerationMeta {
  provider: string;
  model: string;
  tokensUsed?: number;
  generationTimeMs: number;
  trackCount: number;
  totalNotes: number;
}

export interface GenerationResponse {
  id: string;
  compositionPlan: CompositionPlan;
  midiDataBase64: string;
  fileName: string;
  meta: GenerationMeta;
}

// Style preset (from knowledge base)

export interface SubStylePreset {
  id: SubStyle;
  name: string;
  description: string;
  parentStyle: StyleCategory;
  bpm: {
    default: number;
    range: [number, number];
  };
  keys: string[];
  timeSignature: TimeSignature;
  swing: number;
  harmonicCharacter: string[];
  drumCharacter: string[];
  melodicCharacter: string[];
  bassCharacter: string[];
  commonProgressions: string[][];
  recommendedInstruments: {
    chords: string[];
    melody: string[];
    bass: string[];
    pads: string[];
  };
  productionNotes: string[];
  instrumentGuidance?: string;
  drumPatterns: {
    kick: string;
    snare: string;
    hihat: string;
    percussion: string;
  };
}

export interface StyleCategoryGroup {
  id: StyleCategory;
  name: string;
  description: string;
  subStyles: SubStylePreset[];
}
