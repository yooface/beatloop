import { makeAutoObservable } from 'mobx';
import type { CreativeIntent, MidiIdea, MidiIdeaGenerateResponse, StyleCategory, SubStyle } from '../types/composition';

export interface MidiIdeasContext {
  style: StyleCategory;
  subStyle: SubStyle;
  keyRoot: string;
  mode: string;
  bpm: number;
  bars: number;
  loopType?: 'hook_melody' | 'arp_loop' | 'chord_melody' | 'mixed_batch';
  creativeIntent?: CreativeIntent;
  selectedIdeaId?: string | null;
}

class MidiIdeasStore {
  loading = false;
  error: string | null = null;
  ideas: MidiIdea[] = [];
  batchId: string | null = null;
  meta: MidiIdeaGenerateResponse['meta'] | null = null;
  context: MidiIdeasContext | null = null;

  constructor() {
    makeAutoObservable(this);
  }

  setLoading() {
    this.loading = true;
    this.error = null;
  }

  setSuccess(resp: MidiIdeaGenerateResponse, context?: MidiIdeasContext) {
    this.loading = false;
    this.ideas = resp.ideas;
    this.batchId = resp.batchId;
    this.meta = resp.meta;
    if (context) this.context = context;
  }

  setIdeas(
    ideas: MidiIdea[],
    batchId?: string,
    context?: MidiIdeasContext,
    meta?: MidiIdeaGenerateResponse['meta'] | null,
  ) {
    this.loading = false;
    this.ideas = ideas;
    if (batchId !== undefined) this.batchId = batchId;
    this.meta = meta || null;
    if (context) this.context = context;
  }

  setContext(context: MidiIdeasContext | null) {
    this.context = context;
  }

  setError(error: string) {
    this.loading = false;
    this.error = error;
  }

  clearError() {
    this.loading = false;
    this.error = null;
  }

  reset() {
    this.loading = false;
    this.error = null;
    this.ideas = [];
    this.batchId = null;
    this.meta = null;
    this.context = null;
  }
}

export const midiIdeasStore = new MidiIdeasStore();
