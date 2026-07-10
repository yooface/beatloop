import type { AICostBreakdown, AIUsage, ChordEntry, CreativeIntent, NoteEvent } from './composition';

export type MidiIdeaLoopType = 'hook_melody' | 'arp_loop' | 'chord_melody' | 'mixed_batch';

export interface MidiIdeaGenerateRequest {
  style: string;
  subStyle: string;
  key?: string;
  bpm: number;
  bars: number;
  count?: number;
  loopType?: MidiIdeaLoopType;
  modelId: number;
  creativeIntent?: CreativeIntent;
}

export interface MidiIdeaInstrument {
  program: number;
  programName: string;
  family?: string;
  role?: string;
}

export interface MidiIdea {
  id: string;
  title: string;
  description: string;
  type: 'melody';
  key: string;
  mode: string;
  bpm: number;
  bars: number;
  loopType?: Exclude<MidiIdeaLoopType, 'mixed_batch'>;
  layout?: 'integrated' | 'melody_with_context' | 'single_line' | 'arp_with_topline' | 'integrated_chord_melody';
  voicingStyle?: string;
  productionNotes?: string;
  dawTips?: string[];
  vstSuggestions?: string[];
  instrumentChoice?: string;
  instrument: MidiIdeaInstrument;
  contextInstrument?: MidiIdeaInstrument;
  moodTags: string[];
  chordProgression: ChordEntry[];
  melodyNotes: NoteEvent[];
  chordNotes?: NoteEvent[];
  score?: number;
  scoreNotes?: string[];
  midiDataBase64?: string;
  fileName?: string;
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
