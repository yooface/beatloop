import { useEffect } from 'react';
import { observer } from 'mobx-react-lite';
import { Table, Tag, Popconfirm, message } from 'antd';
import { Icon } from '@iconify/react';
import { useNavigate } from 'react-router-dom';
import { generationStore, historyStore, userStore } from '../stores';
import type { HistoryItem } from '../stores/history.store';
import { setPreviewPlan } from '../services/preview-bridge';
import './History.scss';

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

const HistoryPage = observer(function HistoryPage() {
  const navigate = useNavigate();
  const visibleItems = historyStore.visibleItems;

  useEffect(() => {
    historyStore.fetch();
  }, []);

  const handlePreview = (item: HistoryItem) => {
    generationStore.reset();
    setPreviewPlan(item.compositionPlan);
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

  const handleToggleStar = async (item: HistoryItem) => {
    try {
      await historyStore.toggleStar(item);
    } catch {
      message.error('星标更新失败');
    }
  };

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
          <div className="history-page__view-switch" role="group" aria-label="历史记录筛选">
            <button
              type="button"
              className={!historyStore.showStarredOnly ? 'history-page__view-switch-btn history-page__view-switch-btn--active' : 'history-page__view-switch-btn'}
              onClick={() => historyStore.setShowStarredOnly(false)}
            >
              <Icon icon="mdi:view-list-outline" />
              全部
              <span>{historyStore.items.length}</span>
            </button>
            <button
              type="button"
              className={historyStore.showStarredOnly ? 'history-page__view-switch-btn history-page__view-switch-btn--active' : 'history-page__view-switch-btn'}
              onClick={() => historyStore.setShowStarredOnly(true)}
            >
              <Icon icon="mdi:star" />
              星标
              <span>{historyStore.starredCount}</span>
            </button>
          </div>
        </div>
      </div>

      <Table<HistoryItem>
        className="history-table"
        dataSource={visibleItems}
        rowKey={record => String(record.id || record.createdAt)}
        pagination={visibleItems.length > 15 ? { pageSize: 15, showSizeChanger: false } : false}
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
            render: (_, record) => (
              <button
                type="button"
                className={`history-table__star-btn${record.isStarred ? ' history-table__star-btn--active' : ''}`}
                title={record.isStarred ? '取消星标' : '标为星标'}
                aria-label={record.isStarred ? '取消星标' : '标为星标'}
                onClick={() => handleToggleStar(record)}
              >
                <Icon icon={record.isStarred ? 'mdi:star' : 'mdi:star-outline'} />
              </button>
            ),
          },
          {
            title: '风格',
            key: 'style',
            width: 220,
            render: (_, record) => (
              <span className="history-table__style">
                <Tag color={categoryColor(record.style)}>{record.subStyle}</Tag>
                <span className="history-table__style-cat">{categoryLabel(record.style)}</span>
              </span>
            ),
          },
          { title: '调式', dataIndex: 'key', key: 'key', width: 110 },
          { title: 'BPM', dataIndex: 'bpm', key: 'bpm', width: 80, render: (value: number) => <Tag color="green">{value}</Tag> },
          {
            title: '模型',
            dataIndex: 'modelName',
            key: 'modelName',
            width: 130,
            ellipsis: true,
            render: (value: string) => value
              ? <span style={{ color: 'var(--text-secondary)', fontSize: 12 }}>{value}</span>
              : <span style={{ color: 'var(--text-tertiary)' }}>-</span>,
          },
          {
            title: '和弦/中心',
            key: 'chords',
            width: 280,
            ellipsis: true,
            render: (_, record) => (
              <span className="history-table__chords">
                {(record.compositionPlan?.chordProgression || []).map((chord: any, index: number) => (
                  <span key={index} className="history-table__chord">{chord.chord}</span>
                ))}
              </span>
            ),
          },
          {
            title: '轨道',
            key: 'tracks',
            width: 260,
            render: (_, record) => (
              <span className="history-table__tracks">
                {(record.compositionPlan?.tracks || []).map((track: any) => (
                  <Tag key={track.name} color={track.midiChannel === 9 ? 'orange' : 'blue'} style={{ margin: '1px 2px' }}>
                    {track.instrument?.name || track.programName || track.type}
                  </Tag>
                ))}
              </span>
            ),
          },
          {
            title: '时间',
            dataIndex: 'createdAt',
            key: 'time',
            width: 160,
            render: (value: string) => {
              const date = new Date(value);
              return `${date.getFullYear()}/${String(date.getMonth() + 1).padStart(2, '0')}/${String(date.getDate()).padStart(2, '0')} ${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
            },
          },
          {
            title: '操作',
            key: 'actions',
            width: 120,
            fixed: 'right',
            render: (_, record) => (
              <div className="history-table__actions">
                <button
                  type="button"
                  className="history-table__action-btn"
                  title="预览"
                  aria-label="预览"
                  onClick={() => handlePreview(record)}
                >
                  <Icon icon="mdi:play" />
                </button>
                <button
                  type="button"
                  className="history-table__action-btn"
                  title="下载 MIDI"
                  aria-label="下载 MIDI"
                  onClick={() => handleDownload(record)}
                >
                  <Icon icon="mdi:download" />
                </button>
                <Popconfirm title="删除这条记录？" onConfirm={() => handleDelete(record)} okText="删除" cancelText="取消">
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
            ),
          },
        ]}
      />
    </div>
  );
});

export default HistoryPage;
