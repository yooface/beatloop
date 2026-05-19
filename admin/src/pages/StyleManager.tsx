import React, { useEffect, useState } from 'react';
import { Table, Tag, Button, Modal, Input, InputNumber, Select, message, Space, Collapse, Popconfirm } from 'antd';
import { EditOutlined, PlusOutlined, DeleteOutlined } from '@ant-design/icons';
import { fetchAllStyles, updateStyle, createStyle, deleteStyle, type StyleData } from '../services/admin-api';
import './StyleManager.scss';

export default function StyleManager() {
  const [styles, setStyles] = useState<StyleData[]>([]);
  const [loading, setLoading] = useState(false);
  const [editing, setEditing] = useState<StyleData | null>(null);
  const [adding, setAdding] = useState(false);
  const [newStyle, setNewStyle] = useState({ id: '', name: '', parent_style: 'trap' as string, description: '' });

  useEffect(() => { setLoading(true); loadStyles().finally(() => setLoading(false)); }, []);
  const loadStyles = () => fetchAllStyles().then(d => setStyles(d.styles)).catch(() => message.error('加载失败'));

  const handleAdd = async () => {
    if (!newStyle.id || !newStyle.name) { message.warning('ID 和名称必填'); return; }
    try { await createStyle(newStyle); await loadStyles(); setAdding(false); setNewStyle({ id: '', name: '', parent_style: 'trap', description: '' }); message.success('已创建'); }
    catch (e: any) { message.error(e.message || '创建失败'); }
  };
  const handleDelete = async (id: string) => {
    try { await deleteStyle(id); setStyles(prev => prev.filter(s => s.id !== id)); message.success('已删除'); }
    catch { message.error('删除失败'); }
  };
  const handleSave = async (values: Partial<StyleData>) => {
    if (!editing) return;
    try { await updateStyle(editing.id, values); setStyles(prev => prev.map(s => s.id === editing.id ? { ...s, ...values } : s)); message.success('已保存'); setEditing(null); }
    catch { message.error('保存失败'); }
  };

  const boomBap = styles.filter(s => s.parent_style === 'boom-bap');
  const trap = styles.filter(s => s.parent_style === 'trap');

  const columns = [
    { title: 'ID', dataIndex: 'id', key: 'id', render: (v: string) => <Tag color="#1DB954">{v}</Tag>, width: 140 },
    { title: '名称', dataIndex: 'name', key: 'name', width: 120 },
    { title: 'BPM', key: 'bpm', width: 130, render: (_: unknown, r: StyleData) => `${r.bpm_default} (${r.bpm_min}-${r.bpm_max})` },
    { title: 'Swing', dataIndex: 'swing', key: 'swing', width: 70, render: (v: number) => `${Math.round(v * 100)}%` },
    { title: '描述', dataIndex: 'description', key: 'desc', ellipsis: true },
    { title: '操作', key: 'actions', width: 140,
      render: (_: unknown, r: StyleData) => (
        <Space>
          <Button icon={<EditOutlined />} size="small" onClick={() => setEditing(r)}>编辑</Button>
          <Popconfirm title="删除风格？" description="级联删除所有关联数据" onConfirm={() => handleDelete(r.id)} okText="删除" cancelText="取消">
            <Button icon={<DeleteOutlined />} size="small" danger>删除</Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <div className="style-manager">
      <div className="style-manager__header">
        <span className="style-manager__count">共 {styles.length} 种子风格</span>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => setAdding(true)}>新增风格</Button>
      </div>
      <Collapse className="style-manager__collapse" defaultActiveKey={['boom-bap', 'trap']}
        items={[
          { key: 'boom-bap', label: <span style={{ fontWeight: 600, fontSize: 15, color: '#1DB954' }}>BoomBap ({boomBap.length})</span>,
            children: <Table dataSource={boomBap} columns={columns} rowKey="id" pagination={false} size="small" scroll={{ x: 800 }} /> },
          { key: 'trap', label: <span style={{ fontWeight: 600, fontSize: 15, color: '#1677ff' }}>Trap ({trap.length})</span>,
            children: <Table dataSource={trap} columns={columns} rowKey="id" pagination={false} size="small" scroll={{ x: 800 }} /> },
        ]} />
      <Modal title={`编辑: ${editing?.name || ''}`} open={!!editing} onCancel={() => setEditing(null)} footer={null} width={'70%'} destroyOnClose>
        {editing && <EditForm initial={editing} onSave={handleSave} onCancel={() => setEditing(null)} />}
      </Modal>
      <Modal title="新增风格" open={adding} onCancel={() => setAdding(false)} onOk={handleAdd} okText="创建" cancelText="取消">
        <Space direction="vertical" style={{ width: '100%' }} size="middle">
          <Field label="ID">{<Input value={newStyle.id} onChange={e => setNewStyle(p => ({ ...p, id: e.target.value }))} placeholder="my-new-style" />}</Field>
          <Field label="名称">{<Input value={newStyle.name} onChange={e => setNewStyle(p => ({ ...p, name: e.target.value }))} placeholder="我的新风格" />}</Field>
          <Field label="父风格">{<Select value={newStyle.parent_style} onChange={v => setNewStyle(p => ({ ...p, parent_style: v }))}
            options={[{ label: 'Boom Bap', value: 'boom-bap' }, { label: 'Trap', value: 'trap' }]} style={{ width: '100%' }} />}</Field>
          <Field label="描述">{<Input.TextArea value={newStyle.description} onChange={e => setNewStyle(p => ({ ...p, description: e.target.value }))} rows={2} />}</Field>
        </Space>
      </Modal>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <div><div className="edit-form__field-label">{label}</div>{children}</div>;
}

function EditForm({ initial, onSave, onCancel }: {
  initial: StyleData; onSave: (v: Partial<StyleData>) => Promise<void>; onCancel: () => void;
}) {
  const [data, setData] = useState<Partial<StyleData>>({ ...initial });
  const [saving, setSaving] = useState(false);
  const fields: { label: string; key: keyof StyleData; type: 'text' | 'area' | 'num' }[] = [
    { label: '名称', key: 'name', type: 'text' },
    { label: '描述', key: 'description', type: 'area' },
    { label: '默认 BPM', key: 'bpm_default', type: 'num' },
    { label: '最小 BPM', key: 'bpm_min', type: 'num' },
    { label: '最大 BPM', key: 'bpm_max', type: 'num' },
    { label: 'Swing', key: 'swing', type: 'num' },
    { label: '和声特征', key: 'harmonic_character', type: 'area' },
    { label: '旋律特征', key: 'melodic_character', type: 'area' },
    { label: '贝斯特征', key: 'bass_character', type: 'area' },
    { label: '鼓组特征', key: 'drum_character', type: 'area' },
    { label: '制作建议', key: 'production_notes', type: 'area' },
    { label: '乐器建议', key: 'instrument_guidance', type: 'area' },
  ];

  return (
    <Space direction="vertical" style={{ width: '100%' }} size="middle">
      {fields.map(f => (
        <Field key={f.key} label={f.label}>
          {f.type === 'area' ? (
            <Input.TextArea value={(data as any)[f.key] || ''} onChange={e => setData(p => ({ ...p, [f.key]: e.target.value }))} rows={f.key === 'instrument_guidance' ? 8 : 3} />
          ) : f.type === 'num' ? (
            <InputNumber value={(data as any)[f.key]} onChange={v => setData(p => ({ ...p, [f.key]: v }))} style={{ width: '100%' }} step={f.key === 'swing' ? 0.05 : 1} />
          ) : (
            <Input value={(data as any)[f.key] || ''} onChange={e => setData(p => ({ ...p, [f.key]: e.target.value }))} />
          )}
        </Field>
      ))}
      <div className="edit-form__actions">
        <Button onClick={onCancel}>取消</Button>
        <Button type="primary" loading={saving} onClick={async () => { setSaving(true); await onSave(data); setSaving(false); }}>保存</Button>
      </div>
    </Space>
  );
}
