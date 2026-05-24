import { useEffect } from 'react';
import { observer } from 'mobx-react-lite';
import { Table, Button, Tag, Popconfirm, message } from 'antd';
import { PlayCircleOutlined, DownloadOutlined, DeleteOutlined } from '@ant-design/icons';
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

  return (
    <div className="history-page">
      <div className="history-page__top">
        <div>
          <h1 className="history-page__heading">生成历史</h1>
          <p className="history-page__sub">浏览、预览和下载你的 Beat 创作记录</p>
        </div>
        {!userStore.isLoggedIn && (
          <span className="history-page__guest-badge">
            访客模式 · 最多 5 条 · <a onClick={() => userStore.setLoginOpen(true)}>登录解锁</a>
          </span>
        )}
      </div>

      <Table<HistoryItem>
        className="history-table"
        dataSource={historyStore.items}
        rowKey={record => String(record.id || record.createdAt)}
        pagination={historyStore.items.length > 15 ? { pageSize: 15, showSizeChanger: false } : false}
        locale={{ emptyText: '还没有生成记录，去首页创作一条吧' }}
        columns={[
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
            render: (value: string) => value ? <span style={{ color: '#999', fontSize: 12 }}>{value}</span> : <span style={{ color: '#555' }}>-</span>,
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
              <Button.Group>
                <Button size="small" icon={<PlayCircleOutlined />} onClick={() => handlePreview(record)} />
                <Button size="small" icon={<DownloadOutlined />} onClick={() => handleDownload(record)} />
                <Popconfirm title="删除这条记录？" onConfirm={() => handleDelete(record)} okText="删除" cancelText="取消">
                  <Button size="small" danger icon={<DeleteOutlined />} />
                </Popconfirm>
              </Button.Group>
            ),
          },
        ]}
      />
    </div>
  );
});

export default HistoryPage;
