import React, { useEffect, useMemo, useState } from 'react';
import { Table, Tag, Button, Modal, Input, InputNumber, Select, message, Space, Collapse, Popconfirm } from 'antd';
import { EditOutlined, PlusOutlined, DeleteOutlined, SoundOutlined } from '@ant-design/icons';
import {
  fetchAllStyles,
  updateStyle,
  createStyle,
  deleteStyle,
  fetchStyleInstruments,
  updateStyleInstruments,
  type StyleData,
} from '../services/admin-api';
import { authStore } from '../stores';
import './StyleManager.scss';

const CATEGORY_OPTIONS = [
  { label: 'Boom Bap / Sample', value: 'boom-bap' },
  { label: 'Trap / 808', value: 'trap' },
  { label: 'Melodic / Emo', value: 'melodic' },
  { label: 'Alternative / Experimental', value: 'alternative' },
  { label: 'Underground / Regional', value: 'underground' },
  { label: 'Type Beat', value: 'type-beat' },
  { label: 'Global / Fusion', value: 'global' },
  { label: 'Electronic / Club', value: 'electronic' },
];

const STYLE_INSTRUMENT_SLOTS = [
  { role: 'kick', label: 'Kick', group: 'Drums' },
  { role: 'snare', label: 'Snare', group: 'Drums' },
  { role: 'clap', label: 'Clap', group: 'Drums' },
  { role: 'hihat', label: 'Hi-hat', group: 'Drums' },
  { role: 'percussion', label: 'Percussion', group: 'Drums' },
  { role: '808 Sub', label: '808 Sub / Low End', group: 'Instrument-first' },
  { role: 'Rhodes', label: 'Rhodes / Keys', group: 'Instrument-first' },
  { role: 'Piano', label: 'Piano', group: 'Instrument-first' },
  { role: 'Guitar', label: 'Guitar', group: 'Instrument-first' },
  { role: 'Flute', label: 'Flute / Woodwind', group: 'Instrument-first' },
  { role: 'Bell', label: 'Bell / Pluck', group: 'Instrument-first' },
  { role: 'Pad', label: 'Pad / Atmosphere', group: 'Instrument-first' },
  { role: 'Brass', label: 'Brass / Horn', group: 'Instrument-first' },
  { role: 'Strings', label: 'Strings', group: 'Instrument-first' },
  { role: 'FX', label: 'FX / Texture', group: 'Instrument-first' },
];

interface OneShotOption {
  id: number;
  name: string;
  role: string;
  instrument_type: string;
}

function categoryLabel(id: string): string {
  return CATEGORY_OPTIONS.find(category => category.value === id)?.label || id;
}

function readKeys(value: unknown): string[] {
  if (Array.isArray(value)) return value;
  if (typeof value !== 'string') return [];
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return value ? value.split(',').map(item => item.trim()).filter(Boolean) : [];
  }
}

export default function StyleManager() {
  const [styles, setStyles] = useState<StyleData[]>([]);
  const [loading, setLoading] = useState(false);
  const [editing, setEditing] = useState<StyleData | null>(null);
  const [adding, setAdding] = useState(false);
  const [instModal, setInstModal] = useState<StyleData | null>(null);
  const [newStyle, setNewStyle] = useState({ id: '', name: '', parent_style: 'trap', description: '' });

  const loadStyles = async () => {
    try {
      const data = await fetchAllStyles();
      setStyles(data.styles);
    } catch {
      message.error('加载风格失败');
    }
  };

  useEffect(() => {
    setLoading(true);
    loadStyles().finally(() => setLoading(false));
  }, []);

  const groupedStyles = useMemo(() => {
    const groups = new Map<string, StyleData[]>();
    for (const style of styles) {
      if (!groups.has(style.parent_style)) groups.set(style.parent_style, []);
      groups.get(style.parent_style)!.push(style);
    }
    return Array.from(groups.entries()).sort(([a], [b]) => categoryLabel(a).localeCompare(categoryLabel(b)));
  }, [styles]);

  const handleAdd = async () => {
    if (!newStyle.id || !newStyle.name) {
      message.warning('ID 和名称必填');
      return;
    }
    try {
      await createStyle(newStyle);
      await loadStyles();
      setAdding(false);
      setNewStyle({ id: '', name: '', parent_style: 'trap', description: '' });
      message.success('已创建');
    } catch (error: any) {
      message.error(error.message || '创建失败');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteStyle(id);
      setStyles(prev => prev.filter(style => style.id !== id));
      message.success('已删除');
    } catch {
      message.error('删除失败');
    }
  };

  const handleSave = async (values: Partial<StyleData>) => {
    if (!editing) return;
    try {
      await updateStyle(editing.id, values);
      setStyles(prev => prev.map(style => style.id === editing.id ? { ...style, ...values } : style));
      message.success('已保存');
      setEditing(null);
    } catch {
      message.error('保存失败');
    }
  };

  const columns = [
    { title: 'ID', dataIndex: 'id', key: 'id', render: (value: string) => <Tag color="#1DB954">{value}</Tag>, width: 180 },
    { title: '名称', dataIndex: 'name', key: 'name', width: 180 },
    { title: '分类', dataIndex: 'parent_style', key: 'parent_style', width: 180, render: (value: string) => categoryLabel(value) },
    { title: 'BPM', key: 'bpm', width: 150, render: (_: unknown, record: StyleData) => `${record.bpm_default} (${record.bpm_min}-${record.bpm_max})` },
    { title: 'Swing', dataIndex: 'swing', key: 'swing', width: 90, render: (value: number) => `${Math.round((value || 0) * 100)}%` },
    { title: '描述', dataIndex: 'description', key: 'desc', ellipsis: true },
    {
      title: '操作',
      key: 'actions',
      width: 270,
      render: (_: unknown, record: StyleData) => (
        <Space>
          <Button icon={<EditOutlined />} size="small" onClick={() => setEditing(record)}>编辑</Button>
          <Button icon={<SoundOutlined />} size="small" onClick={() => setInstModal(record)}>音色池</Button>
          <Popconfirm
            title="删除风格？"
            description="会级联删除关联数据"
            onConfirm={() => handleDelete(record.id)}
            okText="删除"
            cancelText="取消"
          >
            <Button icon={<DeleteOutlined />} size="small" danger />
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <div className="style-manager">
      <div className="style-manager__header">
        <span className="style-manager__count">共 {styles.length} 种风格</span>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => setAdding(true)}>新增风格</Button>
      </div>

      <Collapse
        className="style-manager__collapse"
        defaultActiveKey={groupedStyles.map(([id]) => id)}
        items={groupedStyles.map(([id, rows]) => ({
          key: id,
          label: <span style={{ fontWeight: 600, fontSize: 15, color: '#1DB954' }}>{categoryLabel(id)} ({rows.length})</span>,
          children: <Table dataSource={rows} columns={columns} rowKey="id" pagination={false} size="small" loading={loading} />,
        }))}
      />

      <Modal title={`编辑：${editing?.name || ''}`} open={!!editing} onCancel={() => setEditing(null)} footer={null} width={760} destroyOnHidden>
        {editing && <EditForm initial={editing} onSave={handleSave} onCancel={() => setEditing(null)} />}
      </Modal>

      {instModal && <InstrumentModal style={instModal} onClose={() => setInstModal(null)} />}

      <Modal title="新增风格" open={adding} onCancel={() => setAdding(false)} onOk={handleAdd} okText="创建" cancelText="取消">
        <Space direction="vertical" style={{ width: '100%' }} size="middle">
          <Field label="ID"><Input value={newStyle.id} onChange={e => setNewStyle(prev => ({ ...prev, id: e.target.value }))} placeholder="cloud-rap" /></Field>
          <Field label="名称"><Input value={newStyle.name} onChange={e => setNewStyle(prev => ({ ...prev, name: e.target.value }))} placeholder="Cloud Rap" /></Field>
          <Field label="分类"><Select value={newStyle.parent_style} onChange={value => setNewStyle(prev => ({ ...prev, parent_style: value }))} options={CATEGORY_OPTIONS} style={{ width: '100%' }} /></Field>
          <Field label="描述"><Input.TextArea value={newStyle.description} onChange={e => setNewStyle(prev => ({ ...prev, description: e.target.value }))} rows={2} /></Field>
        </Space>
      </Modal>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <div><div className="edit-form__field-label">{label}</div>{children}</div>;
}

function EditForm({ initial, onSave, onCancel }: {
  initial: StyleData;
  onSave: (values: Partial<StyleData>) => Promise<void>;
  onCancel: () => void;
}) {
  const [data, setData] = useState<Partial<StyleData>>({ ...initial });
  const [saving, setSaving] = useState(false);

  const fields: { label: string; key: keyof StyleData; type: 'text' | 'area' | 'num' | 'keys' | 'category' }[] = [
    { label: '名称', key: 'name', type: 'text' },
    { label: '分类', key: 'parent_style', type: 'category' },
    { label: '描述', key: 'description', type: 'area' },
    { label: '推荐调式', key: 'recommended_keys', type: 'keys' },
    { label: '默认 BPM', key: 'bpm_default', type: 'num' },
    { label: '最小 BPM', key: 'bpm_min', type: 'num' },
    { label: '最大 BPM', key: 'bpm_max', type: 'num' },
    { label: 'Swing', key: 'swing', type: 'num' },
    { label: '和声特征', key: 'harmonic_character', type: 'area' },
    { label: '旋律特征', key: 'melodic_character', type: 'area' },
    { label: '低频 / 808 特征', key: 'bass_character', type: 'area' },
    { label: '鼓组特征', key: 'drum_character', type: 'area' },
    { label: '制作建议', key: 'production_notes', type: 'area' },
    { label: '乐器建议 / Instrument-first 指令', key: 'instrument_guidance', type: 'area' },
  ];

  return (
    <div style={{ maxHeight: '65vh', overflow: 'auto', paddingRight: 4 }}>
      <Space direction="vertical" style={{ width: '100%' }} size="middle">
        {fields.map(field => (
          <Field key={field.key} label={field.label}>
            {field.type === 'area' ? (
              <Input.TextArea
                value={(data as any)[field.key] || ''}
                onChange={e => setData(prev => ({ ...prev, [field.key]: e.target.value }))}
                rows={field.key === 'instrument_guidance' ? 10 : 4}
              />
            ) : field.type === 'num' ? (
              <InputNumber
                value={(data as any)[field.key]}
                onChange={value => setData(prev => ({ ...prev, [field.key]: value }))}
                style={{ width: '100%' }}
                step={field.key === 'swing' ? 0.05 : 1}
              />
            ) : field.type === 'category' ? (
              <Select
                value={(data as any)[field.key]}
                onChange={value => setData(prev => ({ ...prev, [field.key]: value }))}
                options={CATEGORY_OPTIONS}
                style={{ width: '100%' }}
              />
            ) : field.type === 'keys' ? (
              <Select
                mode="tags"
                value={readKeys((data as any)[field.key])}
                onChange={value => setData(prev => ({ ...prev, [field.key]: value }))}
                style={{ width: '100%' }}
                options={[
                  'C major', 'C minor', 'C# major', 'C# minor', 'D major', 'D minor', 'D# major', 'D# minor',
                  'E major', 'E minor', 'F major', 'F minor', 'F# major', 'F# minor', 'G major', 'G minor',
                  'G# major', 'G# minor', 'A major', 'A minor', 'A# major', 'A# minor', 'B major', 'B minor',
                ].map(key => ({ label: key, value: key }))}
              />
            ) : (
              <Input value={(data as any)[field.key] || ''} onChange={e => setData(prev => ({ ...prev, [field.key]: e.target.value }))} />
            )}
          </Field>
        ))}
        <div className="edit-form__actions">
          <Button onClick={onCancel}>取消</Button>
          <Button
            type="primary"
            loading={saving}
            onClick={async () => {
              setSaving(true);
              await onSave(data);
              setSaving(false);
            }}
          >
            保存
          </Button>
        </div>
      </Space>
    </div>
  );
}

function InstrumentModal({ style, onClose }: { style: StyleData; onClose: () => void }) {
  const [instruments, setInstruments] = useState<Record<string, number | null>>({});
  const [allShots, setAllShots] = useState<OneShotOption[]>([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchStyleInstruments(style.id).then(data => {
      const map: Record<string, number> = {};
      for (const inst of data.instruments) map[inst.role] = inst.one_shot_id;
      setInstruments(map);
    }).catch(() => {});

    fetch('/api/admin/one-shots?all=true', { headers: { 'x-admin-key': authStore.getKey() } })
      .then(resp => resp.json())
      .then(data => setAllShots((data.oneShots || []).map((shot: any) => ({
        id: shot.id,
        name: shot.name,
        role: shot.role,
        instrument_type: shot.instrument_type,
      }))))
      .catch(() => {});
  }, [style.id]);

  const handleSave = async () => {
    setSaving(true);
    try {
      await updateStyleInstruments(style.id, instruments);
      message.success('音色池已保存');
      onClose();
    } catch {
      message.error('保存失败');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      title={`${style.name} - 音色池`}
      open
      onCancel={onClose}
      onOk={handleSave}
      okText="保存"
      cancelText="取消"
      confirmLoading={saving}
      width={760}
      destroyOnHidden
    >
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '8px 16px', maxHeight: '50vh', overflow: 'auto' }}>
        {STYLE_INSTRUMENT_SLOTS.map(slot => {
          const slotNeedle = slot.role.toLowerCase();
          const filtered = allShots.filter(shot => {
            const text = `${shot.role} ${shot.instrument_type} ${shot.name}`.toLowerCase();
            return text.includes(slotNeedle) || (slot.group === 'Drums' && shot.role === slot.role);
          });
          const options = (filtered.length > 0 ? filtered : allShots).map(shot => ({
            label: `${shot.name} · ${shot.instrument_type || shot.role}`,
            value: shot.id,
          }));

          return (
            <div key={slot.role} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{ fontSize: 12, color: '#999', minWidth: 135, textAlign: 'right', flexShrink: 0 }}>{slot.label}</span>
              <Select
                allowClear
                showSearch
                placeholder="未选择"
                value={instruments[slot.role] || undefined}
                onChange={value => setInstruments(prev => ({ ...prev, [slot.role]: value ?? null }))}
                style={{ flex: 1 }}
                size="small"
                options={options}
                optionFilterProp="label"
                getPopupContainer={trigger => trigger.parentElement!}
              />
            </div>
          );
        })}
      </div>
    </Modal>
  );
}
