import { useState, useEffect } from 'react';
import { Table, Button, Modal, Tag, Descriptions, message } from 'antd';
import { EyeOutlined } from '@ant-design/icons';
import { fetchAllHistory, fetchHistoryDetail, type HistoryRecord, type HistoryDetail } from '../services/admin-api';

export default function HistoryViewer() {
  const [records, setRecords] = useState<HistoryRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [detailOpen, setDetailOpen] = useState(false);
  const [detail, setDetail] = useState<HistoryDetail | null>(null);

  const load = async (p = 1) => {
    setLoading(true);
    try {
      const data = await fetchAllHistory(p, 15);
      setRecords(data.records);
      setTotal(data.total);
      setPage(p);
    } catch { /* */ }
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const viewDetail = async (id: number) => {
    try {
      const data = await fetchHistoryDetail(id);
      setDetail(data.record);
      setDetailOpen(true);
    } catch { message.error('加载详情失败'); }
  };

  return (
    <div className="model-manager">
      <div className="model-manager__header">
        <div>
          <h2>生成记录</h2>
          <p className="model-manager__count">{total} 条记录</p>
        </div>
      </div>

      <Table<HistoryRecord>
        dataSource={records}
        rowKey="id"
        loading={loading}
        size="middle"
        pagination={{ current: page, total, pageSize: 15, showSizeChanger: false, onChange: p => load(p) }}
        columns={[
          { title: 'ID', dataIndex: 'id', key: 'id', width: 60 },
          {
            title: '用户', key: 'user', width: 180,
            render: (_: any, r: HistoryRecord) => (
              <span>
                <span style={{ color: '#fff' }}>{r.nickname || '—'}</span>
                <br />
                <span style={{ color: '#666', fontSize: 12 }}>{r.email || '—'}</span>
              </span>
            ),
          },
          {
            title: '风格', key: 'style', width: 140,
            render: (_: any, r: HistoryRecord) => (
              <span>
                <Tag color={r.style === 'boom-bap' ? '#1DB954' : '#1677ff'}>{r.sub_style}</Tag>
                <span style={{ color: '#999', fontSize: 12 }}>{r.style === 'boom-bap' ? 'Boom Bap' : 'Trap'}</span>
              </span>
            ),
          },
          { title: '调式', dataIndex: 'key_name', key: 'key', width: 90 },
          { title: 'BPM', dataIndex: 'bpm', key: 'bpm', width: 60, render: (v: number) => <Tag color="green">{v}</Tag> },
          { title: '小节', dataIndex: 'bars', key: 'bars', width: 60 },
          { title: '模型', dataIndex: 'model_name', key: 'model', width: 110, ellipsis: true,
            render: (v: string) => v ? <span style={{ color: '#999', fontSize: 12 }}>{v}</span> : <span style={{ color: '#555' }}>—</span> },
          { title: '轨道', dataIndex: 'trackCount', key: 'tracks', width: 60 },
          { title: '和弦', dataIndex: 'chordCount', key: 'chords', width: 60 },
          { title: '时间', dataIndex: 'created_at', key: 'time', width: 150,
            render: (v: string) => {
              const d = new Date(v);
              return `${d.getFullYear()}/${String(d.getMonth()+1).padStart(2,'0')}/${String(d.getDate()).padStart(2,'0')} ${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`;
            },
          },
          { title: '详情', key: 'detail', width: 60,
            render: (_: any, r: HistoryRecord) => (
              <Button size="small" type="text" icon={<EyeOutlined />} onClick={() => viewDetail(r.id)} />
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
        destroyOnClose
      >
        {detail && (
          <div>
            <Descriptions column={2} size="small" bordered
              contentStyle={{ background: '#1E1E1E', color: '#ccc' }}
              labelStyle={{ background: '#2a2a2a', color: '#999' }}
            >
              <Descriptions.Item label="用户">{detail.nickname} ({detail.email})</Descriptions.Item>
              <Descriptions.Item label="风格">
                <Tag color={detail.style === 'boom-bap' ? '#1DB954' : '#1677ff'}>{detail.subStyle}</Tag>
              </Descriptions.Item>
              <Descriptions.Item label="调式">{detail.key}</Descriptions.Item>
              <Descriptions.Item label="BPM">{detail.bpm}</Descriptions.Item>
              <Descriptions.Item label="小节数">{detail.bars}</Descriptions.Item>
              <Descriptions.Item label="模型">{detail.modelName || '—'}</Descriptions.Item>
              <Descriptions.Item label="轨道数">{detail.compositionPlan?.tracks?.length || 0}</Descriptions.Item>
              <Descriptions.Item label="总音符数">
                {detail.compositionPlan?.tracks?.reduce((sum: number, t: any) => sum + (t.notes?.length || 0), 0) || 0}
              </Descriptions.Item>
              <Descriptions.Item label="生成时间">
                {(() => { const d = new Date(detail.createdAt); return `${d.getFullYear()}/${String(d.getMonth()+1).padStart(2,'0')}/${String(d.getDate()).padStart(2,'0')} ${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}:${String(d.getSeconds()).padStart(2,'0')}`; })()}
              </Descriptions.Item>
            </Descriptions>

            <h4 style={{ color: '#fff', marginTop: 16, marginBottom: 8 }}>和弦走向</h4>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {(detail.compositionPlan?.chordProgression || []).map((c: any, i: number) => (
                <Tag key={i} color="#1DB954">{c.chord}</Tag>
              ))}
            </div>

            <h4 style={{ color: '#fff', marginTop: 16, marginBottom: 8 }}>轨道列表</h4>
            <Table
              dataSource={detail.compositionPlan?.tracks || []}
              rowKey="name"
              size="small"
              pagination={false}
              columns={[
                { title: '轨道名', dataIndex: 'name', key: 'name' },
                { title: '类型', dataIndex: 'type', key: 'type', width: 100,
                  render: (v: string) => <Tag color={v?.includes('drum') || ['kick','snare','clap','hihat','percussion'].includes(v) ? 'orange' : 'blue'}>{v}</Tag> },
                { title: 'MIDI 通道', dataIndex: 'midiChannel', key: 'ch', width: 90, render: (v: number) => v === 9 ? <Tag color="orange">10 (鼓)</Tag> : <Tag>{v != null ? v + 1 : '—'}</Tag> },
                { title: '音色', key: 'prog', width: 160, ellipsis: true,
                  render: (_: any, t: any) => (
                    <span style={{ color: '#999', fontSize: 12 }}>
                      {t.programName || (t.program != null ? `GM ${t.program}` : '—')}
                    </span>
                  ),
                },
                { title: '音符数', key: 'notes', width: 70, render: (_: any, t: any) => t.notes?.length || 0 },
              ]}
            />

            <h4 style={{ color: '#fff', margin: '20px 0 10px', fontSize: 15 }}>使用指南</h4>
            {detail.compositionPlan?.usageGuide?.overallNotes && (
              <div style={{
                background: 'rgba(29,185,132,0.08)',
                border: '1px solid rgba(29,185,132,0.2)',
                borderRadius: 8,
                padding: '12px 16px',
                marginBottom: 12,
                color: '#ccc',
                fontSize: 13,
                lineHeight: 1.7,
              }}>
                {detail.compositionPlan.usageGuide.overallNotes}
              </div>
            )}
            {(detail.compositionPlan?.usageGuide?.perTrack || []).map((g: any, i: number) => (
              <div key={i} style={{
                background: '#1E1E1E',
                border: '1px solid #333',
                borderRadius: 8,
                padding: '12px 16px',
                marginBottom: 8,
              }}>
                <div style={{ color: '#fff', fontWeight: 600, fontSize: 13, marginBottom: 4 }}>
                  {g.trackName || `轨道 ${i+1}`}
                  {g.suggestedVST && <span style={{ fontWeight: 400, color: '#1DB954', marginLeft: 12 }}>VST: {g.suggestedVST}</span>}
                </div>
                {g.mixNotes && <div style={{ color: '#999', fontSize: 12, lineHeight: 1.6 }}>{g.mixNotes}</div>}
              </div>
            ))}
          </div>
        )}
      </Modal>
    </div>
  );
}
