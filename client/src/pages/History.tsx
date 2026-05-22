import { useEffect } from 'react';
import { observer } from 'mobx-react-lite';
import { Table, Button, Tag, Popconfirm, message } from 'antd';
import { PlayCircleOutlined, DownloadOutlined, DeleteOutlined } from '@ant-design/icons';
import { historyStore, userStore } from '../stores';
import type { HistoryItem } from '../stores/history.store';
import { setPreviewPlan } from '../services/preview-bridge';
import { useNavigate } from 'react-router-dom';
import './History.scss';

const HistoryPage = observer(function HistoryPage() {
  const navigate = useNavigate();

  useEffect(() => { historyStore.fetch(); }, []);

  const handlePreview = (item: HistoryItem) => {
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
    } catch { message.error('下载失败'); }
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
        rowKey={r => String(r.id || r.createdAt)}
        pagination={historyStore.items.length > 15 ? { pageSize: 15, showSizeChanger: false } : false}
        locale={{ emptyText: '还没有生成记录，去首页创作一条吧' }}
        columns={[
          {
            title: '风格', key: 'style', width: 180,
            render: (_, r) => (
              <span className="history-table__style">
                <Tag color={r.style === 'boom-bap' ? '#1DB954' : '#1677ff'}>{r.subStyle}</Tag>
                <span className="history-table__style-cat">{r.style === 'boom-bap' ? 'Boom Bap' : 'Trap'}</span>
              </span>
            ),
          },
          { title: '调式', dataIndex: 'key', key: 'key', width: 100 },
          { title: 'BPM', dataIndex: 'bpm', key: 'bpm', width: 80, render: (v: number) => <Tag color="green">{v}</Tag> },
          { title: '模型', dataIndex: 'modelName', key: 'modelName', width: 120, ellipsis: true,
            render: (v: string) => v ? <span style={{ color: '#999', fontSize: 12 }}>{v}</span> : <span style={{ color: '#555' }}>—</span> },
          {
            title: '和弦走向', key: 'chords', width: 280, ellipsis: true,
            render: (_, r) => (
              <span className="history-table__chords">
                {(r.compositionPlan?.chordProgression || []).map((c: any, i: number) => (
                  <span key={i} className="history-table__chord">{c.chord}</span>
                ))}
              </span>
            ),
          },
          {
            title: '轨道', key: 'tracks', width: 240,
            render: (_, r) => (
              <span className="history-table__tracks">
                {(r.compositionPlan?.tracks || []).map((t: any) => (
                  <Tag key={t.name} color={t.midiChannel === 9 ? 'orange' : 'blue'} style={{ margin: '1px 2px' }}>{t.type}</Tag>
                ))}
              </span>
            ),
          },
          {
            title: '时间', dataIndex: 'createdAt', key: 'time', width: 160,
            render: (v: string) => {
              const d = new Date(v);
              return `${d.getFullYear()}/${String(d.getMonth() + 1).padStart(2, '0')}/${String(d.getDate()).padStart(2, '0')} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
            },
          },
          {
            title: '操作', key: 'actions', width: 120, fixed: 'right',
            render: (_, r) => (
              <Button.Group>
                <Button size="small" icon={<PlayCircleOutlined />} onClick={() => handlePreview(r)} />
                <Button size="small" icon={<DownloadOutlined />} onClick={() => handleDownload(r)} />
                <Popconfirm title="删除这条记录？" onConfirm={() => handleDelete(r)} okText="删除" cancelText="取消">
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
