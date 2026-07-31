export type GenerationProgressPhase =
  | 'preparing'
  | 'generating'
  | 'validating'
  | 'compiling'
  | 'completed'
  | 'failed';

export interface GenerationProgressState {
  requestId: string;
  mode: 'beat' | 'ideas';
  phase: GenerationProgressPhase;
  message: string;
  startedAt: number;
  updatedAt: number;
}

const states = new Map<string, GenerationProgressState>();
const CLEANUP_DELAY_MS = 10 * 60 * 1000;

function scheduleCleanup(requestId: string) {
  const timer = setTimeout(() => states.delete(requestId), CLEANUP_DELAY_MS);
  timer.unref?.();
}

export function readGenerationRequestId(value: string | undefined): string | null {
  const requestId = value?.trim();
  return requestId && /^[a-zA-Z0-9_-]{8,80}$/.test(requestId) ? requestId : null;
}

export const generationProgressService = {
  start(requestId: string, mode: GenerationProgressState['mode'], message: string) {
    const now = Date.now();
    states.set(requestId, {
      requestId,
      mode,
      phase: 'preparing',
      message,
      startedAt: now,
      updatedAt: now,
    });
    scheduleCleanup(requestId);
  },

  update(requestId: string, phase: GenerationProgressPhase, message: string) {
    const current = states.get(requestId);
    if (!current) return;
    states.set(requestId, { ...current, phase, message, updatedAt: Date.now() });
  },

  get(requestId: string) {
    return states.get(requestId) || null;
  },
};
