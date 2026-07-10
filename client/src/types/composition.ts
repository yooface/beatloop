// Composition Plan types — the canonical contract between AI, server, and client

export type StyleCategory = string;

export type SubStyle = string;

export type TrackType =
  | 'chords' | 'melody' | 'counterMelody' | 'bass' | 'pad' | 'fx'
  | 'kick' | 'snare' | 'clap' | 'hihat' | 'percussion' | 'drumKit'
  | '808' | 'oh' | 'crash' | 'cowbell' | 'tom' | 'ride' | 'rimshot' | 'tambourine' | 'shaker' | 'perc'
  | 'riser' | 'oneShot';

export type TrackKind = 'melodic' | 'drum' | 'fx' | 'oneShot';

export type TrackRole =
  | 'lead'
  | 'chords'
  | 'counter'
  | 'bass'
  | 'texture'
  | 'rhythm'
  | 'accent'
  | 'transition';

export type TrackImportance = 'primary' | 'support' | 'texture' | 'optional';

export type TrackDensity = 'verySparse' | 'sparse' | 'medium' | 'dense';

export type AIProvider = 'claude' | 'openai' | 'compatible';

// 创作意图用于在不改变风格语法的前提下，约束本次 Beat 的取舍。
export type CreativeMood =
  | 'dark' | 'melancholic' | 'luxurious' | 'aggressive'
  | 'warm' | 'ethereal' | 'dreamy' | 'gritty'
  | 'nostalgic' | 'chill' | 'tense' | 'uplifting';
export type CreativeDensity = 'sparse' | 'balanced' | 'dense';
export type CreativeSpace = 'open' | 'balanced' | 'tight';

export interface CreativeIntent {
  moods?: CreativeMood[];
  melodyDensity?: CreativeDensity;
  space?: CreativeSpace;
  preferredInstruments?: string[];
  excludedInstruments?: string[];
}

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

export interface TrackInstrument {
  id?: string;
  name: string;
  family?: string;
  program?: number;
  programName?: string;
}

export interface CompositionTrack {
  name: string;
  type: TrackType;
  kind?: TrackKind;
  instrument?: TrackInstrument;
  role?: TrackRole | string;
  importance?: TrackImportance;
  density?: TrackDensity;
  behavior?: string;
  midiChannel: number;
  program?: number;
  programName?: string;
  controlChanges?: ControlChangeEvent[];
  pitchBends?: PitchBendEvent[];
  sourceDsl?: string[];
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
  creativeIntent?: CreativeIntent;
  chordProgression: ChordEntry[];
  tracks: CompositionTrack[];
  usageGuide: UsageGuide;
  ideaDetails?: {
    id?: string;
    title?: string;
    description?: string;
    loopType?: 'hook_melody' | 'arp_loop' | 'chord_melody';
    layout?: 'integrated' | 'melody_with_context' | 'single_line' | 'arp_with_topline' | 'integrated_chord_melody';
    voicingStyle?: string;
    moodTags?: string[];
    productionNotes?: string;
    dawTips?: string[];
    vstSuggestions?: string[];
    instrumentChoice?: string;
    primaryInstrument?: {
      program: number;
      programName: string;
      family?: string;
      role?: string;
    };
  };
  generationMeta?: {
    provider?: string;
    model?: string;
    tokensUsed?: number;
    usage?: AIUsage;
    estimatedCost?: AICostBreakdown;
    generationTimeMs?: number;
  };
}

// Generation request (client → server)

export interface GenerationRequest {
  style: StyleCategory;
  subStyle: SubStyle;
  key: string;
  bpm: number;
  bars: number;
  modelId: number;
  creativeIntent?: CreativeIntent;
}

export interface GenerationMeta {
  provider: string;
  model: string;
  tokensUsed?: number;
  usage?: AIUsage;
  estimatedCost?: AICostBreakdown;
  generationTimeMs: number;
  trackCount: number;
  totalNotes: number;
}

export interface AIUsage {
  promptTokens?: number;
  completionTokens?: number;
  totalTokens?: number;
  promptCacheHitTokens?: number;
  promptCacheMissTokens?: number;
}

export interface AICostBreakdown {
  currency: 'CNY';
  total: number;
  prompt: number;
  completion: number;
  promptCacheHit: number;
  promptCacheMiss: number;
  estimated: boolean;
  pricingModel?: string;
}

export interface GenerationResponse {
  id: string;
  compositionPlan: CompositionPlan;
  midiDataBase64?: string;
  fileName: string;
  meta: GenerationMeta;
}

export interface MidiIdeaGenerateRequest {
  style: string;
  subStyle: string;
  key?: string;
  bpm: number;
  bars: number;
  count?: number;
  loopType?: 'hook_melody' | 'arp_loop' | 'chord_melody' | 'mixed_batch';
  modelId: number;
  creativeIntent?: CreativeIntent;
}

export interface MidiIdea {
  id: string;
  historyId?: number;
  isStarred?: boolean;
  title: string;
  description: string;
  type: 'melody';
  key: string;
  mode: string;
  bpm: number;
  bars: number;
  loopType?: 'hook_melody' | 'arp_loop' | 'chord_melody';
  layout?: 'integrated' | 'melody_with_context' | 'single_line' | 'arp_with_topline' | 'integrated_chord_melody';
  voicingStyle?: string;
  productionNotes?: string;
  dawTips?: string[];
  vstSuggestions?: string[];
  instrumentChoice?: string;
  instrument: {
    program: number;
    programName: string;
    family?: string;
    role?: string;
  };
  contextInstrument?: {
    program: number;
    programName: string;
    family?: string;
    role?: string;
  };
  moodTags: string[];
  chordProgression: ChordEntry[];
  melodyNotes: NoteEvent[];
  chordNotes?: NoteEvent[];
  score?: number;
  scoreNotes?: string[];
  midiDataBase64?: string;
  fileName?: string;
}

export type GMInstrumentPoolRole = 'primary' | 'harmony' | 'texture';

export interface GMInstrumentPoolItem {
  program: number;
  programName: string;
  family: string;
  weight: number;
  enabled?: boolean;
  hint?: string;
}

export interface GMInstrumentPool {
  primary: GMInstrumentPoolItem[];
  harmony: GMInstrumentPoolItem[];
  texture: GMInstrumentPoolItem[];
}

export interface MidiIdeaGenerateResponse {
  batchId: string;
  ideas: MidiIdea[];
  creativeIntent?: CreativeIntent;
  meta: {
    provider: string;
    model: string;
    tokensUsed?: number;
    usage?: AIUsage;
    estimatedCost?: AICostBreakdown;
    generationTimeMs: number;
  };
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
  isActive?: boolean;
  isFeatured?: boolean;
  featuredOrder?: number;
  displayTags?: string[];
  moodTags?: string[];
  soundTags?: string[];
  searchAliases?: string[];
  cardDescription?: string;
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

export type DiscoveryTagType = 'mood' | 'sound';

export interface DiscoveryTag {
  id: string;
  type: DiscoveryTagType;
  label: string;
  subtitle?: string;
  icon: string;
  sortOrder: number;
}
