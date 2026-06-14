import { useEffect, useMemo, useState } from 'react';
import { observer } from 'mobx-react-lite';
import { Table, Tag, Popconfirm, message } from 'antd';
import { Icon } from '@iconify/react';
import { useNavigate } from 'react-router-dom';
import { generationStore, historyStore, playerStore, userStore } from '../stores';
import type { HistoryItem } from '../stores/history.store';
import { setPreviewPlan } from '../services/preview-bridge';
import { setIdeaHistoryGroup } from '../services/midi-ideas-bridge';
import { fetchStyles } from '../services/api-client';
import './History.scss';

type HistoryView = 'beat' | 'idea';

interface HistoryRow {
  key: string;
  kind: 'beat' | 'idea-group' | 'idea';
  item?: HistoryItem;
  children?: HistoryRow[];
  groupItems?: HistoryItem[];
  batchId?: string | null;
  createdAt: string;
}

const CATEGORY_LABELS: Record<string, string> = {
  'boom-bap': 'Boom Bap',
  trap: 'Trap',
  melodic: 'Melodic',
  underground: 'Underground',
  alternative: 'Alternative',
  'type-beat': 'Type Beat',
  global: 'Global',
  electronic: 'Electronic',
};

function categoryLabel(style: string) {
  return CATEGORY_LABELS[style] || style.replace(/-/g, ' ').replace(/\b\w/g, char => char.toUpperCase());
}

function categoryColor(style: string) {
  if (style === 'boom-bap') return '#1DB954';
  if (style === 'trap') return '#1677ff';
  if (style === 'type-beat') return '#722ed1';
  if (style === 'global') return '#fa8c16';
  return '#13c2c2';
}

function formatTime(value: string) {
  const date = new Date(value);
  return `${date.getFullYear()}/${String(date.getMonth() + 1).padStart(2, '0')}/${String(date.getDate()).padStart(2, '0')} ${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
}

function formatElapsed(ms?: number) {
  if (!ms || !Number.isFinite(ms)) return '';
  if (ms < 1000) return `${Math.round(ms)} ms`;
  return `${(ms / 1000).toFixed(1)} s`;
}

function formatTokens(tokens?: number) {
  if (!tokens || !Number.isFinite(tokens)) return '';
  return Math.round(tokens).toLocaleString();
}

function newestTime(items: HistoryItem[]) {
  return items.reduce((latest, item) => item.createdAt > latest ? item.createdAt : latest, items[0]?.createdAt || '');
}

function originalIdeaOrder(a: HistoryItem, b: HistoryItem) {
  if (typeof a.id === 'number' && typeof b.id === 'number') return a.id - b.id;
  const timeCompare = a.createdAt.localeCompare(b.createdAt);
  if (timeCompare !== 0) return timeCompare;
  return String(a.id || '').localeCompare(String(b.id || ''));
}

function buildRows(items: HistoryItem[], view: HistoryView): HistoryRow[] {
  const filtered = items.filter(item => {
    if (view === 'beat') return item.generationType !== 'idea';
    return item.generationType === 'idea';
  });

  const rows: HistoryRow[] = [];
  const ideaGroups = new Map<string, HistoryItem[]>();

  for (const item of filtered) {
    if (item.generationType === 'idea') {
      const key = item.batchId || `single-${item.id || item.createdAt}`;
      ideaGroups.set(key, [...(ideaGroups.get(key) || []), item]);
      continue;
    }
    rows.push({ key: `beat-${item.id || item.createdAt}`, kind: 'beat', item, createdAt: item.createdAt });
  }

  for (const [batchId, groupItems] of ideaGroups) {
    const sortedGroup = [...groupItems].sort(originalIdeaOrder);
    rows.push({
      key: `idea-group-${batchId}`,
      kind: 'idea-group',
      groupItems: sortedGroup,
      batchId,
      createdAt: newestTime(sortedGroup),
      children: sortedGroup.map(item => ({
        key: `idea-${item.id || item.createdAt}`,
        kind: 'idea',
        item,
        createdAt: item.createdAt,
      })),
    });
  }

  return rows.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

const HistoryPage = observer(function HistoryPage() {
  const navigate = useNavigate();
  const [view, setView] = useState<HistoryView>('idea');
  const [styleNames, setStyleNames] = useState<Record<string, string>>({});
  const visibleItems = historyStore.visibleItems;
  const rows = useMemo(() => buildRows(visibleItems, view), [visibleItems, view]);
  const beatCount = historyStore.items.filter(item => item.generationType !== 'idea').length;
  const ideaGroupCount = buildRows(historyStore.items, 'idea').length;

  useEffect(() => {
    historyStore.fetch();
    fetchStyles().then(data => {
      const next: Record<string, string> = {};
      for (const category of data.categories) {
        for (const style of category.subStyles) next[style.id] = style.name;
      }
      setStyleNames(next);
    }).catch(() => {});
  }, []);

  useEffect(() => {
    if (historyStore.hideCompleteBeatMode && view === 'beat') setView('idea');
  }, [view, historyStore.hideCompleteBeatMode]);

  const handlePlay = (item: HistoryItem) => {
    playerStore.loadAndPlay(item.compositionPlan, {
      source: item.generationType === 'idea' ? 'idea' : 'history',
      title: styleNames[item.subStyle] || item.subStyle,
      subtitle: `${item.key} · ${item.bpm} BPM · ${item.bars} bars`,
      historyId: item.id,
      isStarred: item.isStarred,
    }).catch(() => {
      message.error('播放失败');
    });
  };

  const ideaGroupForItem = (item: HistoryItem) => {
    if (item.generationType !== 'idea') return [];
    const items = historyStore.items.filter(candidate => {
      if (candidate.generationType !== 'idea') return false;
      if (item.batchId) return candidate.batchId === item.batchId;
      return candidate.id === item.id || candidate.createdAt === item.createdAt;
    });
    return items.sort(originalIdeaOrder);
  };

  const handleDetail = (item: HistoryItem) => {
    if (item.generationType === 'idea') {
      const items = ideaGroupForItem(item);
      setIdeaHistoryGroup(items.length ? items : [item], item);
      navigate('/');
      return;
    }
    if (historyStore.hideCompleteBeatMode) return;
    generationStore.reset();
    setPreviewPlan(item.compositionPlan);
    navigate('/beat');
  };

  const handleIdeaGroupDetail = (items: HistoryItem[], selectedItem?: HistoryItem) => {
    setIdeaHistoryGroup(items, selectedItem);
    navigate('/');
  };

  const handleDownload = async (item: HistoryItem) => {
    try {
      const resp = await fetch('/api/generate/download-from-json', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...userStore.authHeaders },
        body: JSON.stringify({ compositionPlan: item.compositionPlan }),
      });
      if (!resp.ok) throw new Error('Download failed');

      const blob = await resp.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${item.subStyle}_${item.key.replace(/\s+/g, '_')}_${item.bpm}bpm.mid`;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      message.error('下载失败');
    }
  };

  const handleDelete = async (item: HistoryItem) => {
    await historyStore.remove(item.id);
  };

  const handleDeleteGroup = async (items: HistoryItem[]) => {
    await historyStore.removeMany(items.map(item => item.id));
  };

  const handleToggleStar = async (item: HistoryItem) => {
    try {
      await historyStore.toggleStar(item);
    } catch {
      message.error('星标更新失败');
    }
  };

  const rowItem = (row: HistoryRow) => row.item || row.groupItems?.[0];

  return (
    <div className="history-page">
      <div className="history-page__top">
        <div>
          <h1 className="history-page__heading">生成历史</h1>
          <p className="history-page__sub">浏览、预览和下载你的 Beat 创作记录</p>
        </div>
        <div className="history-page__actions">
          {!userStore.isLoggedIn && (
            <span className="history-page__guest-badge">
              访客模式 · 最多 5 条 · <a onClick={() => userStore.setLoginOpen(true)}>登录解锁</a>
            </span>
          )}
          <div className="history-page__filters">
            <div className="history-page__view-switch" role="group" aria-label="历史记录类型">
              {[
                { value: 'idea' as const, icon: 'mdi:creation-outline', label: 'Beat 灵感', count: ideaGroupCount },
                ...(!historyStore.hideCompleteBeatMode
                  ? [{ value: 'beat' as const, icon: 'mdi:music-box-multiple-outline', label: '完整 Beat', count: beatCount }]
                  : []),
              ].map(option => (
                <button
                  key={option.value}
                  type="button"
                  className={view === option.value ? 'history-page__view-switch-btn history-page__view-switch-btn--active' : 'history-page__view-switch-btn'}
                  onClick={() => setView(option.value)}
                >
                  <Icon icon={option.icon} />
                  {option.label}
                  <span>{option.count}</span>
                </button>
              ))}
            </div>
            <button
              type="button"
              className={`history-page__star-toggle${historyStore.showStarredOnly ? ' history-page__star-toggle--active' : ''}`}
              onClick={() => historyStore.setShowStarredOnly(!historyStore.showStarredOnly)}
            >
              <Icon icon={historyStore.showStarredOnly ? 'mdi:star' : 'mdi:star-outline'} />
              仅星标
            </button>
          </div>
        </div>
      </div>

      <Table<HistoryRow>
        className="history-table"
        dataSource={rows}
        rowKey={record => record.key}
        pagination={rows.length > 15 ? { pageSize: 15, showSizeChanger: false } : false}
        expandable={{
          rowExpandable: record => record.kind === 'idea-group',
          defaultExpandAllRows: false,
        }}
        locale={{
          emptyText: historyStore.showStarredOnly
            ? '还没有星标记录，点亮喜欢的生成结果后就会出现在这里'
            : '还没有生成记录，去首页创作一条吧',
        }}
        columns={[
          {
            title: '',
            key: 'star',
            width: 56,
            render: (_, record) => {
              if (record.kind === 'idea-group') {
                const starred = record.groupItems?.filter(item => item.isStarred).length || 0;
                return <span className="history-table__group-count">{starred ? `${starred}★` : ''}</span>;
              }
              const item = record.item!;
              return (
                <button
                  type="button"
                  className={`history-table__star-btn${item.isStarred ? ' history-table__star-btn--active' : ''}`}
                  title={item.isStarred ? '取消星标' : '标为星标'}
                  aria-label={item.isStarred ? '取消星标' : '标为星标'}
                  onClick={() => handleToggleStar(item)}
                >
                  <Icon icon={item.isStarred ? 'mdi:star' : 'mdi:star-outline'} />
                </button>
              );
            },
          },
          {
            title: '风格',
            key: 'style',
            width: 220,
            render: (_, record) => {
              const item = rowItem(record)!;
              const isIdea = record.kind === 'idea-group' || record.kind === 'idea';
              return (
                <span className="history-table__style">
                  <Tag color={isIdea ? categoryColor(item.style) : categoryColor(item.style)}>
                    {item.subStyle}
                  </Tag>
                  <span className="history-table__style-cat">
                    {categoryLabel(item.style)}
                  </span>
                </span>
              );
            },
          },
          { title: '调式', key: 'key', width: 110, render: (_, record) => rowItem(record)?.key },
          { title: 'BPM', key: 'bpm', width: 80, render: (_, record) => <Tag color="green">{rowItem(record)?.bpm}</Tag> },
          {
            title: '模型',
            key: 'modelName',
            width: 130,
            ellipsis: true,
            render: (_, record) => {
              const value = rowItem(record)?.modelName;
              return value
                ? <span style={{ color: 'var(--text-secondary)', fontSize: 12 }}>{value}</span>
                : <span style={{ color: 'var(--text-tertiary)' }}>-</span>;
            },
          },
          {
            title: '和声/中心',
            key: 'chords',
            width: 280,
            ellipsis: true,
            render: (_, record) => {
              const item = rowItem(record);
              return (
                <span className="history-table__chords">
                  {(item?.compositionPlan?.chordProgression || []).map((chord: any, index: number) => (
                    <span key={index} className="history-table__chord">{chord.chord}</span>
                  ))}
                </span>
              );
            },
          },
          {
            title: 'Tokens',
            key: 'tokens',
            width: 110,
            render: (_, record) => {
              const value = formatTokens(rowItem(record)?.compositionPlan.generationMeta?.tokensUsed);
              return <span className="history-table__metric">{value}</span>;
            },
          },
          {
            title: '耗时',
            key: 'generationTime',
            width: 100,
            render: (_, record) => {
              const value = formatElapsed(rowItem(record)?.compositionPlan.generationMeta?.generationTimeMs);
              return <span className="history-table__metric">{value}</span>;
            },
          },
          {
            title: '时间',
            key: 'time',
            width: 160,
            render: (_, record) => formatTime(record.createdAt),
          },
          {
            title: '操作',
            key: 'actions',
            width: 170,
            fixed: 'right',
            render: (_, record) => {
              if (record.kind === 'idea-group') {
                const items = record.groupItems || [];
                return (
                  <div className="history-table__actions">
                    <button
                      type="button"
                      className="history-table__action-btn"
                      title="查看灵感组"
                      aria-label="查看灵感组"
                      onClick={() => handleIdeaGroupDetail(items)}
                    >
                      <Icon icon="mdi:file-music-outline" />
                    </button>
                    <Popconfirm title="删除这组 Beat 灵感？" onConfirm={() => handleDeleteGroup(items)} okText="删除" cancelText="取消">
                      <button
                        type="button"
                        className="history-table__action-btn history-table__action-btn--danger"
                        title="删除"
                        aria-label="删除"
                      >
                        <Icon icon="mdi:trash-can-outline" />
                      </button>
                    </Popconfirm>
                  </div>
                );
              }

              const item = record.item!;
              return (
                <div className="history-table__actions">
                  <button type="button" className="history-table__action-btn" title="预览" aria-label="预览" onClick={() => handlePlay(item)}>
                    <Icon icon="mdi:play" />
                  </button>
                  <button type="button" className="history-table__action-btn" title="详情" aria-label="详情" onClick={() => handleDetail(item)}>
                    <Icon icon="mdi:file-music-outline" />
                  </button>
                  <button type="button" className="history-table__action-btn" title="下载 MIDI" aria-label="下载 MIDI" onClick={() => handleDownload(item)}>
                    <Icon icon="mdi:download" />
                  </button>
                  <Popconfirm title="删除这条记录？" onConfirm={() => handleDelete(item)} okText="删除" cancelText="取消">
                    <button type="button" className="history-table__action-btn history-table__action-btn--danger" title="删除" aria-label="删除">
                      <Icon icon="mdi:trash-can-outline" />
                    </button>
                  </Popconfirm>
                </div>
              );
            },
          },
        ]}
      />
    </div>
  );
});

export default HistoryPage;
