import type { CompositionPlan } from '../types/composition';

// Simple module-level bridge — History sets, Generator reads
let _pending: CompositionPlan | null = null;

export function setPreviewPlan(plan: CompositionPlan) { _pending = plan; }
export function takePreviewPlan(): CompositionPlan | null {
  const plan = _pending;
  _pending = null;
  return plan;
}
