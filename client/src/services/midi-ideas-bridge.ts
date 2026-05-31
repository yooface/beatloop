import type { HistoryItem } from '../stores/history.store';

export interface PendingIdeaGroup {
  items: HistoryItem[];
  selectedHistoryKey?: string;
}

let pendingIdeaGroup: PendingIdeaGroup | null = null;

function historyKey(item: HistoryItem): string {
  return String(item.id || item.createdAt);
}

export function setIdeaHistoryGroup(items: HistoryItem[], selectedItem?: HistoryItem) {
  pendingIdeaGroup = {
    items,
    selectedHistoryKey: selectedItem ? historyKey(selectedItem) : undefined,
  };
}

export function takeIdeaHistoryGroup(): PendingIdeaGroup | null {
  const group = pendingIdeaGroup;
  pendingIdeaGroup = null;
  return group;
}

export function ideaIdFromHistoryItem(item: HistoryItem, index: number): string {
  return `history-${item.id || item.createdAt || index}`;
}
