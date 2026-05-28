import type { HistoryItem } from '../stores/history.store';

let pendingIdeaGroup: HistoryItem[] | null = null;

export function setIdeaHistoryGroup(items: HistoryItem[]) {
  pendingIdeaGroup = items;
}

export function takeIdeaHistoryGroup(): HistoryItem[] | null {
  const items = pendingIdeaGroup;
  pendingIdeaGroup = null;
  return items;
}
