import React, { useEffect, useState } from 'react';
import { Table, Tag, Button, Modal, Input, InputNumber, Select, message, Space, Collapse, Popconfirm } from 'antd';
import { EditOutlined, PlusOutlined, DeleteOutlined, SoundOutlined } from '@ant-design/icons';
import { fetchAllStyles, updateStyle, createStyle, deleteStyle, fetchStyleInstruments, updateStyleInstruments, type StyleData } from '../services/admin-api';
import { authStore } from '../stores';
import './StyleManager.scss';

const INSTRUMENT_ROLES = [
  { role: 'kick', label: 'Kick（底鼓）' },
  { role: 'snare', label: 'Snare（军鼓）' },
  { role: 'clap', label: 'Clap（拍手）' },
  { role: 'hihat', label: 'Hi-hat（踩镲）' },
  { role: 'oh', label: 'Open Hi-hat' },
  { role: 'crash', label: 'Crash/Ride' },
  { role: 'percussion', label: 'Percussion' },
  { role: 'bass', label: 'Bass（贝斯）' },
  { role: 'chords', label: 'Chords（和弦）' },
  { role: 'melody', label: 'Melody（旋律）' },
  { role: 'pad', label: 'Pad（铺底）' },
  { role: 'fx', label: 'FX（音效）' },
];

interface OneShotOption { id: number; name: string; role: string; }

export default function StyleManager() {
  const [styles, setStyles] = useState<StyleData[]>([]);
  const [loading, setLoading] = useState(false);
  const [editing, setEditing] = useState<StyleData | null>(null);
  const [adding, setAdding] = useState(false);
  const [instModal, setInstModal] = useState<StyleData | null>(null);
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
    { title: '操作', key: 'actions', width: 230,
      render: (_: unknown, r: StyleData) => (
        <Space>
          <Button icon={<EditOutlined />} size="small" onClick={() => setEditing(r)}>编辑</Button>
          <Button icon={<SoundOutlined />} size="small" onClick={() => setInstModal(r)}>音色库</Button>
          <Popconfirm title="删除风格？" description="级联删除所有关联数据" onConfirm={() => handleDelete(r.id)} okText="删除" cancelText="取消">
            <Button icon={<DeleteOutlined />} size="small" danger />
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
            children: <Table dataSource={boomBap} columns={columns} rowKey="id" pagination={false} size="small" /> },
          { key: 'trap', label: <span style={{ fontWeight: 600, fontSize: 15, color: '#1677ff' }}>Trap ({trap.length})</span>,
            children: <Table dataSource={trap} columns={columns} rowKey="id" pagination={false} size="small" /> },
        ]} />

      {/* Edit modal */}
      <Modal title={`编辑: ${editing?.name || ''}`} open={!!editing} onCancel={() => setEditing(null)} footer={null} width={700} destroyOnClose>
        {editing && <EditForm initial={editing} onSave={handleSave} onCancel={() => setEditing(null)} />}
      </Modal>

      {/* Instrument library modal */}
      {instModal && <InstrumentModal style={instModal} onClose={() => setInstModal(null)} />}

      {/* Add modal */}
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

  const fields: { label: string; key: keyof StyleData; type: 'text' | 'area' | 'num' | 'keys' }[] = [
    { label: '名称', key: 'name', type: 'text' },
    { label: '描述', key: 'description', type: 'area' },
    { label: '推荐调式', key: 'recommended_keys', type: 'keys' },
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
    <div style={{ maxHeight: '65vh', overflow: 'auto', paddingRight: 4 }}>
      <Space direction="vertical" style={{ width: '100%' }} size="middle">
        {fields.map(f => (
          <Field key={f.key} label={f.label}>
            {f.type === 'area' ? (
              <Input.TextArea value={(data as any)[f.key] || ''} onChange={e => setData(p => ({ ...p, [f.key]: e.target.value }))} rows={f.key === 'instrument_guidance' ? 8 : 3} />
            ) : f.type === 'num' ? (
              <InputNumber value={(data as any)[f.key]} onChange={v => setData(p => ({ ...p, [f.key]: v }))} style={{ width: '100%' }} step={f.key === 'swing' ? 0.05 : 1} />
            ) : f.type === 'keys' ? (
              <Select mode="tags" value={typeof (data as any)[f.key] === 'string' ? JSON.parse((data as any)[f.key] || '[]') : ((data as any)[f.key] || [])}
                onChange={v => setData(p => ({ ...p, [f.key]: v }))} style={{ width: '100%' }}
                options={[
                  'C major','C minor','C# major','C# minor',
                  'D major','D minor','D# major','D# minor',
                  'E major','E minor','F major','F minor',
                  'F# major','F# minor','G major','G minor',
                  'G# major','G# minor','A major','A minor',
                  'A# major','A# minor','B major','B minor',
                ].map(k => ({ label: k, value: k }))} />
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
    </div>
  );
}

function InstrumentModal({ style, onClose }: { style: StyleData; onClose: () => void }) {
  const [instruments, setInstruments] = useState<Record<string, number>>({});
  const [allShots, setAllShots] = useState<OneShotOption[]>([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchStyleInstruments(style.id).then(d => {
      const map: Record<string, number> = {};
      for (const inst of d.instruments) map[inst.role] = inst.one_shot_id;
      setInstruments(map);
    }).catch(() => {});
    fetch('/api/admin/one-shots?all=true', { headers: { 'x-admin-key': authStore.getKey() } })
      .then(r => r.json())
      .then(d => setAllShots((d.oneShots || []).map((s: any) => ({ id: s.id, name: s.name, role: s.role }))))
      .catch(() => {});
  }, [style.id]);

  const handleSave = async () => {
    setSaving(true);
    try {
      await updateStyleInstruments(style.id, instruments);
      message.success('音色库已保存');
      onClose();
    } catch { message.error('保存失败'); }
    setSaving(false);
  };

  return (
    <Modal title={`${style.name} — 音色库`} open onCancel={onClose} onOk={handleSave} okText="保存" cancelText="取消"
      confirmLoading={saving} width={650} destroyOnClose>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '8px 16px', maxHeight: '50vh', overflow: 'auto' }}>
        {INSTRUMENT_ROLES.map(r => {
          const filtered = allShots.filter(s => s.role === r.role);
          return (
            <div key={r.role} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{ fontSize: 12, color: '#999', minWidth: 100, textAlign: 'right', flexShrink: 0 }}>{r.label}</span>
              <Select
                allowClear
                placeholder="未选择"
                value={instruments[r.role] || undefined}
                onChange={v => setInstruments(p => ({ ...p, [r.role]: v }))}
                style={{ flex: 1 }}
                size="small"
                options={filtered.map(s => ({ label: s.name, value: s.id }))}
                notFoundContent="无"
                getPopupContainer={trigger => trigger.parentElement!}
              />
            </div>
          );
        })}
      </div>
    </Modal>
  );
}
