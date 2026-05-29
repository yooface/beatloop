import { makeAutoObservable } from 'mobx';
import type { MidiIdea, MidiIdeaGenerateResponse } from '../types/composition';

class MidiIdeasStore {
  loading = false;
  error: string | null = null;
  ideas: MidiIdea[] = [];
  batchId: string | null = null;

  constructor() {
    makeAutoObservable(this);
  }

  setLoading() {
    this.loading = true;
    this.error = null;
  }

  setSuccess(resp: MidiIdeaGenerateResponse) {
    this.loading = false;
    this.ideas = resp.ideas;
    this.batchId = resp.batchId;
  }

  setIdeas(ideas: MidiIdea[], batchId?: string) {
    this.loading = false;
    this.ideas = ideas;
    if (batchId !== undefined) this.batchId = batchId;
  }

  setError(error: string) {
    this.loading = false;
    this.error = error;
  }

  reset() {
    this.loading = false;
    this.error = null;
    this.ideas = [];
    this.batchId = null;
  }
}

export const midiIdeasStore = new MidiIdeasStore();
