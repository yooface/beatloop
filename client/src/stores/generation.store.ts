import { makeAutoObservable } from 'mobx';
import type { GenerationResponse } from '../types/composition';

type State = 'idle' | 'loading' | 'success' | 'error';

class GenerationStore {
  state: State = 'idle';
  result: GenerationResponse | null = null;
  error: string | null = null;

  constructor() {
    makeAutoObservable(this);
  }

  setLoading() {
    this.state = 'loading';
    this.error = null;
  }

  setSuccess(result: GenerationResponse) {
    this.state = 'success';
    this.result = result;
  }

  setError(error: string) {
    this.state = 'error';
    this.error = error;
  }

  clearError() {
    this.state = this.result ? 'success' : 'idle';
    this.error = null;
  }

  reset() {
    this.state = 'idle';
    this.result = null;
    this.error = null;
  }
}

export const generationStore = new GenerationStore();
