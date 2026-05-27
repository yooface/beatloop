import React, { useEffect, useMemo, useState } from 'react';
import {
  Button,
  Empty,
  Input,
  InputNumber,
  Modal,
  Popconfirm,
  Select,
  Space,
  Switch,
  Tabs,
  Tag,
  Typography,
  message,
} from 'antd';
import { Icon } from '@iconify/react';
import {
  createStyle,
  deleteStyle,
  fetchAllStyles,
  fetchStyleInstruments,
  updateStyle,
  updateStyleInstruments,
  type StyleData,
} from '../services/admin-api';
import { authStore } from '../stores';
import './StyleManager.scss';

const { Text } = Typography;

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

const MOOD_TAGS = [
  { label: '梦幻', value: 'dreamy' },
  { label: '阴暗', value: 'dark' },
  { label: '伤感', value: 'sad' },
  { label: '复古', value: 'retro' },
  { label: '攻击性', value: 'aggressive' },
  { label: 'Club', value: 'club' },
  { label: '实验', value: 'experimental' },
];

const SOUND_TAGS = [
  { label: '808', value: '808' },
  { label: '吉他', value: 'guitar' },
  { label: 'Rhodes', value: 'rhodes' },
  { label: '采样', value: 'sample' },
  { label: '鼓很重', value: 'heavy-drums' },
  { label: '旋律优先', value: 'melody-first' },
  { label: '氛围 Pad', value: 'pad' },
  { label: 'Club Drums', value: 'club-drums' },
];

const DISPLAY_TAGS = [
  '808', 'guitar', 'Rhodes', 'sample', 'pad', 'bell', 'club', 'dark', 'melody',
  'drill', 'rage', 'lo-fi', 'trap', 'soul', 'plugg', 'garage',
].map(tag => ({ label: tag, value: tag }));

const KEY_OPTIONS = [
  'C major', 'C minor', 'C# major', 'C# minor', 'D major', 'D minor', 'D# major', 'D# minor',
  'E major', 'E minor', 'F major', 'F minor', 'F# major', 'F# minor', 'G major', 'G minor',
  'G# major', 'G# minor', 'A major', 'A minor', 'A# major', 'A# minor', 'B major', 'B minor',
].map(key => ({ label: key, value: key }));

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

function parseArray(value: unknown): string[] {
  if (Array.isArray(value)) return value.filter(item => typeof item === 'string');
  if (typeof value !== 'string' || !value.trim()) return [];
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed.filter(item => typeof item === 'string') : [];
  } catch {
    return value.split(',').map(item => item.trim()).filter(Boolean);
  }
}

function normalizeStyle(style: StyleData): StyleData {
  return {
    ...style,
    recommended_keys: parseArray(style.recommended_keys) as any,
    display_tags: parseArray(style.display_tags),
    mood_tags: parseArray(style.mood_tags),
    sound_tags: parseArray(style.sound_tags),
    search_aliases: parseArray(style.search_aliases),
    is_active: Number(style.is_active ?? 1),
    is_featured: Number(style.is_featured ?? 0),
    featured_order: Number(style.featured_order ?? 0),
    card_description: style.card_description || '',
  };
}

function toSavePayload(style: Partial<StyleData>) {
  return {
    ...style,
    recommended_keys: parseArray(style.recommended_keys),
    display_tags: parseArray(style.display_tags),
    mood_tags: parseArray(style.mood_tags),
    sound_tags: parseArray(style.sound_tags),
    search_aliases: parseArray(style.search_aliases),
    is_active: Number(style.is_active ?? 1),
    is_featured: Number(style.is_featured ?? 0),
    featured_order: Number(style.featured_order ?? 0),
  };
}

function defaultDraft(): Partial<StyleData> {
  return {
    id: '',
    name: '',
    parent_style: 'trap',
    description: '',
    bpm_default: 140,
    bpm_min: 70,
    bpm_max: 180,
    recommended_keys: [],
    swing: 0,
    is_active: 1,
    is_featured: 0,
    featured_order: 0,
    display_tags: [],
    mood_tags: [],
    sound_tags: [],
    search_aliases: [],
    card_description: '',
  };
}

export default function StyleManager() {
  const [styles, setStyles] = useState<StyleData[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [draft, setDraft] = useState<StyleData | null>(null);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<string>('all');
  const [status, setStatus] = useState<'all' | 'active' | 'inactive'>('all');
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [adding, setAdding] = useState(false);
  const [newStyle, setNewStyle] = useState<Partial<StyleData>>(defaultDraft());
  const [instruments, setInstruments] = useState<Record<string, number | null>>({});
  const [allShots, setAllShots] = useState<OneShotOption[]>([]);

  const loadStyles = async () => {
    setLoading(true);
    try {
      const data = await fetchAllStyles();
      const normalized = data.styles.map(normalizeStyle);
      setStyles(normalized);
      setSelectedId(prev => prev || normalized[0]?.id || null);
    } catch {
      message.error('加载风格失败');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadStyles(); }, []);

  useEffect(() => {
    if (!selectedId) {
      setDraft(null);
      return;
    }
    const selected = styles.find(style => style.id === selectedId) || null;
    setDraft(selected ? normalizeStyle(selected) : null);
  }, [selectedId, styles]);

  useEffect(() => {
    fetch('/api/admin/one-shots?all=true', { headers: { 'x-admin-key': authStore.getKey() } })
      .then(resp => resp.json())
      .then(data => setAllShots((data.oneShots || []).map((shot: any) => ({
        id: shot.id,
        name: shot.name,
        role: shot.role,
        instrument_type: shot.instrument_type,
      }))))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!selectedId) {
      setInstruments({});
      return;
    }
    fetchStyleInstruments(selectedId).then(data => {
      const map: Record<string, number> = {};
      for (const inst of data.instruments) map[inst.role] = inst.one_shot_id;
      setInstruments(map);
    }).catch(() => setInstruments({}));
  }, [selectedId]);

  const filteredStyles = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    return styles.filter(style => {
      if (category !== 'all' && style.parent_style !== category) return false;
      if (status === 'active' && !style.is_active) return false;
      if (status === 'inactive' && style.is_active) return false;
      if (!normalizedQuery) return true;
      return [
        style.id,
        style.name,
        style.description,
        style.parent_style,
        ...(parseArray(style.display_tags)),
        ...(parseArray(style.mood_tags)),
        ...(parseArray(style.sound_tags)),
        ...(parseArray(style.search_aliases)),
      ].join(' ').toLowerCase().includes(normalizedQuery);
    }).sort((a, b) => {
      if (a.is_featured !== b.is_featured) return b.is_featured - a.is_featured;
      if ((a.featured_order || 0) !== (b.featured_order || 0)) return (a.featured_order || 0) - (b.featured_order || 0);
      return a.name.localeCompare(b.name);
    });
  }, [category, query, status, styles]);

  const updateDraft = (patch: Partial<StyleData>) => {
    setDraft(prev => prev ? { ...prev, ...patch } : prev);
  };

  const saveDraft = async () => {
    if (!draft) return;
    setSaving(true);
    try {
      const payload = toSavePayload(draft);
      await updateStyle(draft.id, payload);
      await updateStyleInstruments(draft.id, instruments);
      setStyles(prev => prev.map(style => style.id === draft.id ? normalizeStyle({ ...style, ...payload } as StyleData) : style));
      message.success('已保存');
    } catch (error: any) {
      message.error(error.message || '保存失败');
    } finally {
      setSaving(false);
    }
  };

  const handleCreate = async () => {
    if (!newStyle.id || !newStyle.name || !newStyle.parent_style) {
      message.warning('ID、名称和分类必填');
      return;
    }
    try {
      const payload = toSavePayload(newStyle);
      const created = await createStyle(payload);
      await updateStyle(created.style.id, payload);
      await loadStyles();
      setSelectedId(created.style.id);
      setAdding(false);
      setNewStyle(defaultDraft());
      message.success('已创建');
    } catch (error: any) {
      message.error(error.message || '创建失败');
    }
  };

  const handleDelete = async () => {
    if (!draft) return;
    try {
      await deleteStyle(draft.id);
      setStyles(prev => prev.filter(style => style.id !== draft.id));
      setSelectedId(styles.find(style => style.id !== draft.id)?.id || null);
      message.success('已删除');
    } catch {
      message.error('删除失败');
    }
  };

  return (
    <div className="style-manager">
      <aside className="style-manager__sidebar">
        <div className="style-manager__sidebar-head">
          <div>
            <h2>风格库</h2>
            <p>{styles.length} 个风格</p>
          </div>
          <Button type="primary" icon={<Icon icon="mdi:plus" />} onClick={() => setAdding(true)}>新增</Button>
        </div>

        <Input
          allowClear
          prefix={<Icon icon="mdi:magnify" />}
          placeholder="搜索风格、标签、别名"
          value={query}
          onChange={event => setQuery(event.target.value)}
        />

        <div className="style-manager__filters">
          <Select
            value={category}
            onChange={setCategory}
            options={[{ label: '全部分类', value: 'all' }, ...CATEGORY_OPTIONS]}
          />
          <Select
            value={status}
            onChange={setStatus}
            options={[
              { label: '全部状态', value: 'all' },
              { label: '启用', value: 'active' },
              { label: '停用', value: 'inactive' },
            ]}
          />
        </div>

        <div className="style-manager__list" aria-busy={loading}>
          {filteredStyles.map(style => (
            <button
              key={style.id}
              className={selectedId === style.id ? 'style-manager__item style-manager__item--active' : 'style-manager__item'}
              onClick={() => setSelectedId(style.id)}
            >
              <span>
                <strong>{style.name}</strong>
                <small>{categoryLabel(style.parent_style)}</small>
              </span>
              <span className="style-manager__item-meta">
                {style.is_featured ? <Icon icon="mdi:star" /> : null}
                {!style.is_active ? <Tag>停用</Tag> : null}
              </span>
            </button>
          ))}
          {!filteredStyles.length && <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="没有匹配的风格" />}
        </div>
      </aside>

      <main className="style-manager__detail">
        {!draft ? (
          <Empty description="请选择一个风格" />
        ) : (
          <>
            <div className="style-manager__detail-head">
              <div>
                <div className="style-manager__eyebrow">{draft.id}</div>
                <h1>{draft.name}</h1>
                <Space size={8} wrap>
                  <Tag color="green">{categoryLabel(draft.parent_style)}</Tag>
                  {draft.is_featured ? <Tag color="gold">置顶 #{draft.featured_order || 0}</Tag> : null}
                  {draft.is_active ? <Tag color="blue">前台显示</Tag> : <Tag>已停用</Tag>}
                </Space>
              </div>
              <Space>
                <Popconfirm
                  title="删除这个风格？"
                  description="会级联删除关联数据，历史记录不建议依赖此操作。"
                  onConfirm={handleDelete}
                  okText="删除"
                  cancelText="取消"
                >
                  <Button danger icon={<Icon icon="mdi:trash-can-outline" />}>删除</Button>
                </Popconfirm>
                <Button type="primary" loading={saving} icon={<Icon icon="mdi:content-save-outline" />} onClick={saveDraft}>保存</Button>
              </Space>
            </div>

            <Tabs
              className="style-manager__tabs"
              items={[
                { key: 'basic', label: '基础信息', children: <BasicTab draft={draft} updateDraft={updateDraft} /> },
                { key: 'params', label: '参数', children: <ParamsTab draft={draft} updateDraft={updateDraft} /> },
                { key: 'music', label: '音乐特征', children: <MusicTab draft={draft} updateDraft={updateDraft} /> },
                { key: 'discovery', label: '前台展示', children: <DiscoveryTab draft={draft} updateDraft={updateDraft} /> },
                { key: 'instruments', label: '音色池', children: <InstrumentTab instruments={instruments} setInstruments={setInstruments} allShots={allShots} /> },
                { key: 'prompt', label: 'Prompt 预览', children: <PromptPreview draft={draft} /> },
              ]}
            />
          </>
        )}
      </main>

      <Modal
        title="新增风格"
        open={adding}
        onCancel={() => setAdding(false)}
        onOk={handleCreate}
        okText="创建"
        cancelText="取消"
        width={640}
        destroyOnHidden
      >
        <FormGrid>
          <Field label="ID"><Input value={newStyle.id} onChange={e => setNewStyle(prev => ({ ...prev, id: e.target.value }))} placeholder="cloud-rap" /></Field>
          <Field label="名称"><Input value={newStyle.name} onChange={e => setNewStyle(prev => ({ ...prev, name: e.target.value }))} placeholder="Cloud Rap" /></Field>
          <Field label="分类"><Select value={newStyle.parent_style} onChange={value => setNewStyle(prev => ({ ...prev, parent_style: value }))} options={CATEGORY_OPTIONS} /></Field>
          <Field label="启用"><Switch checked={!!newStyle.is_active} onChange={checked => setNewStyle(prev => ({ ...prev, is_active: checked ? 1 : 0 }))} /></Field>
          <Field label="描述" full><Input.TextArea value={newStyle.description} onChange={e => setNewStyle(prev => ({ ...prev, description: e.target.value }))} rows={3} /></Field>
        </FormGrid>
      </Modal>
    </div>
  );
}

function FormGrid({ children }: { children: React.ReactNode }) {
  return <div className="style-manager__form-grid">{children}</div>;
}

function Field({ label, children, full = false }: { label: string; children: React.ReactNode; full?: boolean }) {
  return (
    <label className={full ? 'style-manager__field style-manager__field--full' : 'style-manager__field'}>
      <span>{label}</span>
      {children}
    </label>
  );
}

function BasicTab({ draft, updateDraft }: { draft: StyleData; updateDraft: (patch: Partial<StyleData>) => void }) {
  return (
    <FormGrid>
      <Field label="名称"><Input value={draft.name} onChange={e => updateDraft({ name: e.target.value })} /></Field>
      <Field label="分类"><Select value={draft.parent_style} onChange={value => updateDraft({ parent_style: value })} options={CATEGORY_OPTIONS} /></Field>
      <Field label="前台启用"><Switch checked={!!draft.is_active} onChange={checked => updateDraft({ is_active: checked ? 1 : 0 })} /></Field>
      <Field label="描述" full><Input.TextArea value={draft.description || ''} onChange={e => updateDraft({ description: e.target.value })} rows={4} /></Field>
    </FormGrid>
  );
}

function ParamsTab({ draft, updateDraft }: { draft: StyleData; updateDraft: (patch: Partial<StyleData>) => void }) {
  return (
    <FormGrid>
      <Field label="默认 BPM"><InputNumber value={draft.bpm_default} onChange={value => updateDraft({ bpm_default: Number(value || 0) })} min={40} max={240} /></Field>
      <Field label="最小 BPM"><InputNumber value={draft.bpm_min} onChange={value => updateDraft({ bpm_min: Number(value || 0) })} min={40} max={240} /></Field>
      <Field label="最大 BPM"><InputNumber value={draft.bpm_max} onChange={value => updateDraft({ bpm_max: Number(value || 0) })} min={40} max={240} /></Field>
      <Field label="Swing"><InputNumber value={draft.swing} onChange={value => updateDraft({ swing: Number(value || 0) })} min={0} max={0.4} step={0.01} /></Field>
      <Field label="推荐调式" full>
        <Select mode="tags" value={parseArray(draft.recommended_keys)} onChange={value => updateDraft({ recommended_keys: value as any })} options={KEY_OPTIONS} />
      </Field>
    </FormGrid>
  );
}

function MusicTab({ draft, updateDraft }: { draft: StyleData; updateDraft: (patch: Partial<StyleData>) => void }) {
  return (
    <FormGrid>
      <Field label="和声特征" full><Input.TextArea value={draft.harmonic_character || ''} onChange={e => updateDraft({ harmonic_character: e.target.value })} rows={5} /></Field>
      <Field label="旋律特征" full><Input.TextArea value={draft.melodic_character || ''} onChange={e => updateDraft({ melodic_character: e.target.value })} rows={5} /></Field>
      <Field label="低频 / 808 特征" full><Input.TextArea value={draft.bass_character || ''} onChange={e => updateDraft({ bass_character: e.target.value })} rows={5} /></Field>
      <Field label="鼓组特征" full><Input.TextArea value={draft.drum_character || ''} onChange={e => updateDraft({ drum_character: e.target.value })} rows={5} /></Field>
      <Field label="制作建议" full><Input.TextArea value={draft.production_notes || ''} onChange={e => updateDraft({ production_notes: e.target.value })} rows={5} /></Field>
      <Field label="乐器建议 / Instrument-first 指令" full><Input.TextArea value={draft.instrument_guidance || ''} onChange={e => updateDraft({ instrument_guidance: e.target.value })} rows={8} /></Field>
    </FormGrid>
  );
}

function DiscoveryTab({ draft, updateDraft }: { draft: StyleData; updateDraft: (patch: Partial<StyleData>) => void }) {
  return (
    <FormGrid>
      <Field label="推荐起点置顶"><Switch checked={!!draft.is_featured} onChange={checked => updateDraft({ is_featured: checked ? 1 : 0 })} /></Field>
      <Field label="置顶排序"><InputNumber value={draft.featured_order} onChange={value => updateDraft({ featured_order: Number(value || 0) })} min={0} /></Field>
      <Field label="卡片短描述" full><Input.TextArea value={draft.card_description || ''} onChange={e => updateDraft({ card_description: e.target.value })} rows={2} maxLength={255} showCount /></Field>
      <Field label="展示标签" full><Select mode="tags" value={parseArray(draft.display_tags)} onChange={value => updateDraft({ display_tags: value })} options={DISPLAY_TAGS} /></Field>
      <Field label="氛围标签" full><Select mode="multiple" value={parseArray(draft.mood_tags)} onChange={value => updateDraft({ mood_tags: value })} options={MOOD_TAGS} /></Field>
      <Field label="声音标签" full><Select mode="multiple" value={parseArray(draft.sound_tags)} onChange={value => updateDraft({ sound_tags: value })} options={SOUND_TAGS} /></Field>
      <Field label="搜索别名" full><Select mode="tags" value={parseArray(draft.search_aliases)} onChange={value => updateDraft({ search_aliases: value })} placeholder="nujabes, sad guitar, dark 808..." /></Field>
    </FormGrid>
  );
}

function InstrumentTab({
  instruments,
  setInstruments,
  allShots,
}: {
  instruments: Record<string, number | null>;
  setInstruments: React.Dispatch<React.SetStateAction<Record<string, number | null>>>;
  allShots: OneShotOption[];
}) {
  return (
    <div className="style-manager__instrument-grid">
      {STYLE_INSTRUMENT_SLOTS.map(slot => {
        const slotNeedle = slot.role.toLowerCase();
        const filtered = allShots.filter(shot => {
          const text = `${shot.role} ${shot.instrument_type} ${shot.name}`.toLowerCase();
          return text.includes(slotNeedle) || (slot.group === 'Drums' && shot.role === slot.role);
        });
        const options = (filtered.length > 0 ? filtered : allShots).map(shot => ({
          label: `${shot.name} / ${shot.instrument_type || shot.role}`,
          value: shot.id,
        }));

        return (
          <Field key={slot.role} label={slot.label}>
            <Select
              allowClear
              showSearch
              placeholder="未选择"
              value={instruments[slot.role] || undefined}
              onChange={value => setInstruments(prev => ({ ...prev, [slot.role]: value ?? null }))}
              options={options}
              optionFilterProp="label"
            />
          </Field>
        );
      })}
    </div>
  );
}

function PromptPreview({ draft }: { draft: StyleData }) {
  const lines = [
    `Style: ${draft.name} (${draft.id})`,
    `Category: ${categoryLabel(draft.parent_style)}`,
    `BPM: ${draft.bpm_default} (${draft.bpm_min}-${draft.bpm_max}), Swing: ${draft.swing}`,
    `Keys: ${parseArray(draft.recommended_keys).join(', ') || '-'}`,
    '',
    'Description:',
    draft.description || '-',
    '',
    'Harmonic Character:',
    draft.harmonic_character || '-',
    '',
    'Melodic Character:',
    draft.melodic_character || '-',
    '',
    'Bass / 808 Character:',
    draft.bass_character || '-',
    '',
    'Drum Character:',
    draft.drum_character || '-',
    '',
    'Production Notes:',
    draft.production_notes || '-',
    '',
    'Instrument Guidance:',
    draft.instrument_guidance || '-',
  ];

  return (
    <div className="style-manager__preview">
      <Text type="secondary">这里展示当前风格会进入 Prompt 的核心知识片段，便于编辑时快速检查语气和完整度。</Text>
      <pre>{lines.join('\n')}</pre>
    </div>
  );
}
