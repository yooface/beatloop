import { useEffect, useState } from 'react';
import { Table, Button, Modal, Tag, Descriptions, message } from 'antd';
import { EyeOutlined } from '@ant-design/icons';
import { fetchAllHistory, fetchHistoryDetail, type HistoryRecord, type HistoryDetail } from '../services/admin-api';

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

export default function HistoryViewer() {
  const [records, setRecords] = useState<HistoryRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [detailOpen, setDetailOpen] = useState(false);
  const [detail, setDetail] = useState<HistoryDetail | null>(null);

  const load = async (nextPage = 1) => {
    setLoading(true);
    try {
      const data = await fetchAllHistory(nextPage, 15);
      setRecords(data.records);
      setTotal(data.total);
      setPage(nextPage);
    } catch {
      message.error('加载生成记录失败');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const viewDetail = async (id: number) => {
    try {
      const data = await fetchHistoryDetail(id);
      setDetail(data.record);
      setDetailOpen(true);
    } catch {
      message.error('加载详情失败');
    }
  };

  return (
    <div>
      <div className="admin-page-header">
        <div className="admin-page-header__heading">
          <h2 className="admin-page-header__title">生成记录</h2>
          <span className="admin-page-header__meta">{total} 条记录</span>
        </div>
      </div>

      <Table<HistoryRecord>
        dataSource={records}
        rowKey="id"
        loading={loading}
        size="middle"
        pagination={{ current: page, total, pageSize: 15, showSizeChanger: false, onChange: next => load(next) }}
        columns={[
          { title: 'ID', dataIndex: 'id', key: 'id', width: 60 },
          {
            title: '用户',
            key: 'user',
            width: 180,
            render: (_: unknown, record) => (
              <span>
                <span style={{ color: 'var(--admin-text)' }}>{record.nickname || '-'}</span>
                <br />
                <span style={{ color: 'var(--admin-text-tertiary)', fontSize: 12 }}>{record.email || '-'}</span>
              </span>
            ),
          },
          {
            title: '风格',
            key: 'style',
            width: 180,
            render: (_: unknown, record) => (
              <span>
                <Tag color={categoryColor(record.style)}>{record.sub_style}</Tag>
                <span style={{ color: 'var(--admin-text-secondary)', fontSize: 12 }}>{categoryLabel(record.style)}</span>
              </span>
            ),
          },
          { title: '调式', dataIndex: 'key_name', key: 'key', width: 100 },
          { title: 'BPM', dataIndex: 'bpm', key: 'bpm', width: 70, render: (value: number) => <Tag color="green">{value}</Tag> },
          { title: '小节', dataIndex: 'bars', key: 'bars', width: 70 },
          {
            title: '模型',
            dataIndex: 'model_name',
            key: 'model',
            width: 130,
            ellipsis: true,
            render: (value: string) => value ? <span style={{ color: 'var(--admin-text-secondary)', fontSize: 12 }}>{value}</span> : <span style={{ color: 'var(--admin-text-tertiary)' }}>-</span>,
          },
          { title: '轨道', dataIndex: 'trackCount', key: 'tracks', width: 70 },
          { title: '和弦', dataIndex: 'chordCount', key: 'chords', width: 70 },
          { title: '时间', dataIndex: 'created_at', key: 'time', width: 160, render: formatTime },
          {
            title: '详情',
            key: 'detail',
            width: 70,
            render: (_: unknown, record) => (
              <Button size="small" type="text" icon={<EyeOutlined />} onClick={() => viewDetail(record.id)} />
            ),
          },
        ]}
      />

      <Modal
        title="生成详情"
        open={detailOpen}
        onCancel={() => setDetailOpen(false)}
        footer={null}
        width="70%"
        destroyOnHidden
      >
        {detail && (
          <div>
            <Descriptions
              column={2}
              size="small"
              bordered
              contentStyle={{ background: 'var(--admin-surface)', color: 'var(--admin-text)' }}
              labelStyle={{ background: 'var(--admin-surface-muted)', color: 'var(--admin-text-secondary)' }}
            >
              <Descriptions.Item label="用户">{detail.nickname} ({detail.email})</Descriptions.Item>
              <Descriptions.Item label="风格">
                <Tag color={categoryColor(detail.style)}>{detail.subStyle}</Tag>
                <span style={{ color: 'var(--admin-text-secondary)', marginLeft: 6 }}>{categoryLabel(detail.style)}</span>
              </Descriptions.Item>
              <Descriptions.Item label="调式">{detail.key}</Descriptions.Item>
              <Descriptions.Item label="BPM">{detail.bpm}</Descriptions.Item>
              <Descriptions.Item label="小节数">{detail.bars}</Descriptions.Item>
              <Descriptions.Item label="模型">{detail.modelName || '-'}</Descriptions.Item>
              <Descriptions.Item label="轨道数">{detail.compositionPlan?.tracks?.length || 0}</Descriptions.Item>
              <Descriptions.Item label="总音符数">
                {detail.compositionPlan?.tracks?.reduce((sum: number, track: any) => sum + (track.notes?.length || 0), 0) || 0}
              </Descriptions.Item>
              <Descriptions.Item label="生成时间">{formatTime(detail.createdAt)}</Descriptions.Item>
            </Descriptions>

            <h4 style={{ color: 'var(--admin-text)', marginTop: 16, marginBottom: 8 }}>和弦/中心</h4>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {(detail.compositionPlan?.chordProgression || []).map((chord: any, index: number) => (
                <Tag key={index} color="green">{chord.chord}</Tag>
              ))}
            </div>

            <h4 style={{ color: 'var(--admin-text)', marginTop: 16, marginBottom: 8 }}>轨道列表</h4>
            <Table
              dataSource={detail.compositionPlan?.tracks || []}
              rowKey="name"
              size="small"
              pagination={false}
              columns={[
                { title: '轨道名', dataIndex: 'name', key: 'name' },
                {
                  title: '乐器',
                  key: 'instrument',
                  width: 170,
                  ellipsis: true,
                  render: (_: unknown, track: any) => track.instrument?.name || track.programName || '-',
                },
                {
                  title: '角色',
                  key: 'role',
                  width: 100,
                  render: (_: unknown, track: any) => <Tag>{track.role || track.type}</Tag>,
                },
                {
                  title: 'MIDI 通道',
                  dataIndex: 'midiChannel',
                  key: 'channel',
                  width: 100,
                  render: (value: number) => value === 9 ? <Tag color="orange">10 鼓组</Tag> : <Tag>{value != null ? value + 1 : '-'}</Tag>,
                },
                { title: '音符数', key: 'notes', width: 80, render: (_: unknown, track: any) => track.notes?.length || 0 },
              ]}
            />

            <h4 style={{ color: 'var(--admin-text)', margin: '20px 0 10px', fontSize: 15 }}>使用指南</h4>
            {detail.compositionPlan?.usageGuide?.overallNotes && (
              <div style={{
                background: 'var(--admin-accent-soft)',
                border: '1px solid var(--admin-accent-border)',
                borderRadius: 8,
                padding: '12px 16px',
                marginBottom: 12,
                color: 'var(--admin-text)',
                fontSize: 13,
                lineHeight: 1.7,
              }}>
                {detail.compositionPlan.usageGuide.overallNotes}
              </div>
            )}
            {(detail.compositionPlan?.usageGuide?.perTrack || []).map((guide: any, index: number) => (
              <div key={index} style={{
                background: 'var(--admin-surface)',
                border: '1px solid var(--admin-border)',
                borderRadius: 8,
                padding: '12px 16px',
                marginBottom: 8,
              }}>
                <div style={{ color: 'var(--admin-text)', fontWeight: 600, fontSize: 13, marginBottom: 4 }}>
                  {guide.trackName || `轨道 ${index + 1}`}
                  {guide.suggestedVST && <span style={{ fontWeight: 400, color: 'var(--admin-accent)', marginLeft: 12 }}>VST: {guide.suggestedVST}</span>}
                </div>
                {guide.mixNotes && <div style={{ color: 'var(--admin-text-secondary)', fontSize: 12, lineHeight: 1.6 }}>{guide.mixNotes}</div>}
              </div>
            ))}
          </div>
        )}
      </Modal>
    </div>
  );
}
