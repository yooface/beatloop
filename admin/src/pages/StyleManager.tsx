import React, { useEffect, useState } from 'react';
import { Table, Tag, Button, Modal, Input, InputNumber, Select, message, Space, Collapse, Popconfirm } from 'antd';
import { EditOutlined, PlusOutlined, DeleteOutlined } from '@ant-design/icons';
import { fetchAllStyles, updateStyle, createStyle, deleteStyle, type StyleData } from '../services/admin-api';

const PARENT_NAMES: Record<string, string> = {
  'boom-bap': 'BoomBap',
  'trap': 'Trap',
};

export default function StyleManager() {
  const [styles, setStyles] = useState<StyleData[]>([]);
  const [loading, setLoading] = useState(false);
  const [editing, setEditing] = useState<StyleData | null>(null);
  const [adding, setAdding] = useState(false);
  const [newStyle, setNewStyle] = useState({ id: '', name: '', parent_style: 'trap', description: '' });
  const [delConfirm, setDelConfirm] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    fetchAllStyles().then(d => setStyles(d.styles)).catch(() => message.error('加载失败')).finally(() => setLoading(false));
  }, []);

  const handleAdd = async () => {
    if (!newStyle.id || !newStyle.name) { message.warning('ID 和名称必填'); return; }
    try {
      await createStyle(newStyle);
      const d = await fetchAllStyles();
      setStyles(d.styles);
      setAdding(false);
      setNewStyle({ id: '', name: '', parent_style: 'trap', description: '' });
      message.success('已创建');
    } catch (e: any) { message.error(e.message || '创建失败'); }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteStyle(id);
      setStyles(prev => prev.filter(s => s.id !== id));
      message.success('已删除');
    } catch { message.error('删除失败'); }
  };

  const handleSave = async (values: Partial<StyleData>) => {
    if (!editing) return;
    try {
      await updateStyle(editing.id, values);
      setStyles(prev => prev.map(s => s.id === editing.id ? { ...s, ...values } : s));
      message.success('已保存');
      setEditing(null);
    } catch { message.error('保存失败'); }
  };

  // Group by parent_style
  const boomBap = styles.filter(s => s.parent_style === 'boom-bap');
  const trap = styles.filter(s => s.parent_style === 'trap');

  const columns = [
    { title: 'ID', dataIndex: 'id', key: 'id', render: (v: string) => <Tag color="#1DB954">{v}</Tag>, width: 140 },
    { title: '名称', dataIndex: 'name', key: 'name', width: 120 },
    { title: 'BPM', key: 'bpm', width: 130, render: (_: any, r: StyleData) => `${r.bpm_default} (${r.bpm_min}-${r.bpm_max})` },
    { title: 'Swing', dataIndex: 'swing', key: 'swing', width: 70, render: (v: number) => `${Math.round(v * 100)}%` },
    { title: '描述', dataIndex: 'description', key: 'desc', ellipsis: true },
    {
      title: '操作', key: 'actions', width: 120,
      render: (_: any, r: StyleData) => (
        <Space>
          <Button icon={<EditOutlined />} size="small" onClick={() => setEditing(r)}>编辑</Button>
          <Popconfirm title="删除风格？" description="将级联删除所有关联鼓组和数据" onConfirm={() => handleDelete(r.id)} okText="删除" cancelText="取消">
            <Button icon={<DeleteOutlined />} size="small" danger>删除</Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <span style={{ color: '#999' }}>共 {styles.length} 种子风格</span>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => setAdding(true)}>新增风格</Button>
      </div>

      <Collapse defaultActiveKey={['boom-bap', 'trap']} style={{ background: 'transparent' }}
        items={[
          {
            key: 'boom-bap',
            label: <span style={{ fontWeight: 600, fontSize: 15, color: '#1DB954' }}>BoomBap ({boomBap.length})</span>,
            children: <Table dataSource={boomBap} columns={columns} rowKey="id" pagination={false} size="small" scroll={{ x: 800 }} />,
          },
          {
            key: 'trap',
            label: <span style={{ fontWeight: 600, fontSize: 15, color: '#1677ff' }}>Trap ({trap.length})</span>,
            children: <Table dataSource={trap} columns={columns} rowKey="id" pagination={false} size="small" scroll={{ x: 800 }} />,
          },
        ]}
      />

      {/* Edit Modal */}
      <Modal title={`编辑: ${editing?.name || ''}`} open={!!editing} onCancel={() => setEditing(null)}
        footer={null} width={700} destroyOnClose>
        {editing && <EditForm initial={editing} onSave={handleSave} onCancel={() => setEditing(null)} />}
      </Modal>

      {/* Add Modal */}
      <Modal title="新增风格" open={adding} onCancel={() => setAdding(false)} onOk={handleAdd}
        okText="创建" cancelText="取消">
        <Space direction="vertical" style={{ width: '100%' }} size="middle">
          <div>
            <div style={{ color: '#999', fontSize: 12, marginBottom: 4 }}>ID (英文, 如 my-style)</div>
            <Input value={newStyle.id} onChange={e => setNewStyle(p => ({ ...p, id: e.target.value }))} placeholder="my-new-style" />
          </div>
          <div>
            <div style={{ color: '#999', fontSize: 12, marginBottom: 4 }}>名称</div>
            <Input value={newStyle.name} onChange={e => setNewStyle(p => ({ ...p, name: e.target.value }))} placeholder="我的新风格" />
          </div>
          <div>
            <div style={{ color: '#999', fontSize: 12, marginBottom: 4 }}>父风格</div>
            <Select value={newStyle.parent_style} onChange={v => setNewStyle(p => ({ ...p, parent_style: v }))}
              options={[{ label: 'Boom Bap', value: 'boom-bap' }, { label: 'Trap', value: 'trap' }]} style={{ width: '100%' }} />
          </div>
          <div>
            <div style={{ color: '#999', fontSize: 12, marginBottom: 4 }}>描述</div>
            <Input.TextArea value={newStyle.description} onChange={e => setNewStyle(p => ({ ...p, description: e.target.value }))} rows={2} />
          </div>
        </Space>
      </Modal>
    </div>
  );
}

// Edit form (same as before but with styles for dark theme)
function EditForm({ initial, onSave, onCancel }: {
  initial: StyleData; onSave: (v: Partial<StyleData>) => Promise<void>; onCancel: () => void;
}) {
  const [data, setData] = useState<Partial<StyleData>>({ ...initial });
  const [saving, setSaving] = useState(false);

  const fields: { label: string; key: keyof StyleData; type: 'text' | 'textarea' | 'number' }[] = [
    { label: '名称', key: 'name', type: 'text' },
    { label: '描述', key: 'description', type: 'textarea' },
    { label: '默认 BPM', key: 'bpm_default', type: 'number' },
    { label: '最小 BPM', key: 'bpm_min', type: 'number' },
    { label: '最大 BPM', key: 'bpm_max', type: 'number' },
    { label: 'Swing', key: 'swing', type: 'number' },
    { label: '和声特征', key: 'harmonic_character', type: 'textarea' },
    { label: '旋律特征', key: 'melodic_character', type: 'textarea' },
    { label: '贝斯特征', key: 'bass_character', type: 'textarea' },
    { label: '鼓组特征', key: 'drum_character', type: 'textarea' },
    { label: '制作建议', key: 'production_notes', type: 'textarea' },
  ];

  return (
    <Space direction="vertical" style={{ width: '100%' }} size="middle">
      {fields.map(f => (
        <div key={f.key}>
          <div style={{ marginBottom: 4, color: '#999', fontSize: 12 }}>{f.label}</div>
          {f.type === 'textarea' ? (
            <Input.TextArea value={(data as any)[f.key] || ''} onChange={e => setData(p => ({ ...p, [f.key]: e.target.value }))} rows={3} />
          ) : f.type === 'number' ? (
            <InputNumber value={(data as any)[f.key]} onChange={v => setData(p => ({ ...p, [f.key]: v }))}
              style={{ width: '100%' }} step={f.key === 'swing' ? 0.05 : 1} />
          ) : (
            <Input value={(data as any)[f.key] || ''} onChange={e => setData(p => ({ ...p, [f.key]: e.target.value }))} />
          )}
        </div>
      ))}
      <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
        <Button onClick={onCancel}>取消</Button>
        <Button type="primary" loading={saving} onClick={async () => { setSaving(true); await onSave(data); setSaving(false); }}>保存</Button>
      </div>
    </Space>
  );
}
