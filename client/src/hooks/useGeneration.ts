// useGeneration — state machine for the beat generation lifecycle
import { useState, useCallback } from 'react';
import type { GenerationRequest, GenerationResponse } from '../types/composition';
import { generateBeat } from '../services/api-client';

export type GenerationState = 'idle' | 'loading' | 'success' | 'error';

interface UseGenerationReturn {
  state: GenerationState;
  result: GenerationResponse | null;
  error: string | null;
  generate: (params: GenerationRequest) => Promise<void>;
  reset: () => void;
}

export function useGeneration(): UseGenerationReturn {
  const [state, setState] = useState<GenerationState>('idle');
  const [result, setResult] = useState<GenerationResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  const generate = useCallback(async (params: GenerationRequest) => {
    setState('loading');
    setError(null);
    try {
      const resp = await generateBeat(params);
      setResult(resp);
      setState('success');
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unknown error';
      setError(message);
      setState('error');
    }
  }, []);

  const reset = useCallback(() => {
    setState('idle');
    setResult(null);
    setError(null);
  }, []);

  return { state, result, error, generate, reset };
}
