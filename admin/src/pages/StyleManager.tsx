import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  Button,
  Collapse,
  Drawer,
  Empty,
  Input,
  InputNumber,
  Modal,
  Popconfirm,
  Select,
  Space,
  Switch,
  Table,
  Tabs,
  Tag,
  Typography,
  Upload,
  message,
} from 'antd';
import { Icon } from '@iconify/react';
import Fuse from 'fuse.js';
import {
  createDrumMidiKit,
  createStyle,
  deleteDrumMidiKit,
  deleteDrumMidiPart,
  deleteMidiReference,
  deleteStyle,
  fetchDiscoveryTags,
  fetchAllStyles,
  fetchDrumMidiKits,
  fetchDrums,
  fetchMidiReferences,
  fetchStyleInstruments,
  generateStyleDraft,
  translateText,
  updateDrumMidiKit,
  updateMidiReference,
  updateStyle,
  updateStyleInstruments,
  uploadDrumMidiPart,
  uploadMidiReference,
  type DiscoveryTag,
  type DrumMidiKitData,
  type DrumMidiPartData,
  type DrumTemplateData,
  type GMInstrumentPool,
  type GMInstrumentPoolItem,
  type GMInstrumentPoolRole,
  type MidiReferenceData,
  type StyleData,
} from '../services/admin-api';
import { authStore } from '../stores';
import { DrumMachine } from '../services/drum-machine';
import DrumEditor from './DrumEditor';
import './StyleManager.scss';

const { Text } = Typography;
const DRUM_PREVIEW_STEPS = 64;
const DRUM_SAMPLE_ROLES = ['kick', '808', 'snare', 'clap', 'hihat', 'oh', 'crash', 'percussion', 'cowbell', 'tom'];
const GM_POOL_ROLES: { key: GMInstrumentPoolRole; label: string; icon: string }[] = [
  { key: 'primary', label: '主旋律 / 一体化音色', icon: 'mdi:music-note' },
  { key: 'harmony', label: '和声 / 铺底音色', icon: 'mdi:piano' },
  { key: 'texture', label: '氛围 / 点缀音色', icon: 'mdi:blur' },
];

const GM_OPTIONS = [
  [0, 'Acoustic Grand Piano', 'piano'], [1, 'Bright Acoustic Piano', 'piano'], [4, 'Electric Piano 1 (Wurlitzer)', 'keys'], [5, 'Electric Piano 2 (Rhodes)', 'keys'],
  [8, 'Celesta', 'bell'], [9, 'Glockenspiel', 'bell'], [10, 'Music Box', 'bell'], [11, 'Vibraphone', 'keys'], [12, 'Marimba', 'keys'], [14, 'Tubular Bells', 'bell'], [15, 'Dulcimer', 'strings'],
  [16, 'Drawbar Organ', 'organ'], [17, 'Percussive Organ', 'organ'], [19, 'Church Organ', 'organ'],
  [24, 'Acoustic Guitar (nylon)', 'guitar'], [25, 'Acoustic Guitar (steel)', 'guitar'], [26, 'Electric Guitar (jazz)', 'guitar'], [27, 'Electric Guitar (clean)', 'guitar'], [28, 'Electric Guitar (muted)', 'guitar'], [29, 'Overdriven Guitar', 'guitar'],
  [48, 'String Ensemble', 'strings'], [49, 'Slow Strings', 'strings'], [50, 'Synth Strings 1', 'strings'], [52, 'Choir Aahs', 'choir'], [53, 'Voice Oohs', 'choir'],
  [56, 'Trumpet', 'brass'], [57, 'Trombone', 'brass'], [60, 'French Horn', 'brass'], [61, 'Brass Section', 'brass'],
  [64, 'Soprano Sax', 'reed'], [65, 'Alto Sax', 'reed'], [66, 'Tenor Sax', 'reed'], [71, 'Clarinet', 'reed'], [73, 'Flute', 'flute'], [75, 'Pan Flute', 'flute'], [76, 'Blown Bottle', 'flute'],
  [80, 'Lead 1 (Square)', 'lead'], [81, 'Lead 2 (Sawtooth)', 'lead'], [82, 'Lead 3 (Calliope)', 'lead'], [84, 'Lead 5 (Charang)', 'lead'], [87, 'Lead 8 (Bass + Lead)', 'lead'],
  [88, 'Pad 1 (New Age)', 'pad'], [89, 'Pad 2 (Warm)', 'pad'], [90, 'Pad 3 (Polysynth)', 'pad'], [91, 'Pad 4 (Choir)', 'pad'], [92, 'Pad 5 (Bowed)', 'pad'], [94, 'Pad 7 (Halo)', 'pad'], [95, 'Pad 8 (Sweep)', 'pad'],
  [96, 'FX 1 (Rain)', 'fx'], [97, 'FX 2 (Soundtrack)', 'fx'], [98, 'FX 3 (Crystal)', 'fx'], [99, 'FX 4 (Atmosphere)', 'fx'], [100, 'FX 5 (Brightness)', 'fx'],
  [104, 'Sitar', 'world'], [107, 'Koto', 'world'], [108, 'Kalimba', 'world'], [114, 'Steel Drums', 'world'],
] as Array<[number, string, string]>;

const GM_SELECT_OPTIONS = GM_OPTIONS.map(([program, name, family]) => ({
  label: `${program} · ${name}`,
  value: program,
  family,
  name,
}));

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
  { role: '808 Sub', label: '808 Sub / Low End', group: 'Bass' },
  { role: 'FX', label: 'FX / Texture', group: 'FX' },
];

const GM_SOUNDFONT_URL = import.meta.env.VITE_SOUNDFONT_URL || '/soundfonts/default.sf3';

interface OneShotOption {
  id: number;
  name: string;
  role: string;
  instrument_type: string;
}

interface MidiReferenceNote {
  startBeat?: number;
  midiNote?: number;
  duration?: number;
  velocity?: number;
  role?: string;
}

class MidiReferencePreviewPlayer {
  private ctx: AudioContext | null = null;
  private synth: any = null;
  private ready: Promise<boolean> | null = null;
  private timers: number[] = [];
  private sources: AudioScheduledSourceNode[] = [];

  private getCtx(): AudioContext {
    if (!this.ctx) this.ctx = new AudioContext();
    return this.ctx;
  }

  private async loadSoundFont(ctx: AudioContext): Promise<boolean> {
    if (this.ready) return this.ready;
    this.ready = (async () => {
      try {
        const fontResp = await fetch(GM_SOUNDFONT_URL);
        if (!fontResp.ok) return false;
        await ctx.audioWorklet.addModule('/spessasynth/spessasynth_processor.js');
        const { WorkletSynthesizer } = await import('spessasynth_lib');
        const synth = new WorkletSynthesizer(ctx, {
          initializeReverbProcessor: true,
          initializeChorusProcessor: true,
          enableEventSystem: false,
        });
        synth.connect(ctx.destination);
        await synth.soundBankManager.addSoundBank(await fontResp.arrayBuffer(), 'main');
        await synth.isReady;
        this.synth = synth;
        return true;
      } catch {
        this.synth = null;
        return false;
      }
    })();
    return this.ready;
  }

  private scheduleFallback(note: MidiReferenceNote, start: number, end: number) {
    const ctx = this.getCtx();
    const midi = Math.max(0, Math.min(127, Math.round(Number(note.midiNote || 60))));
    const velocity = Math.max(0.08, Math.min(0.5, Number(note.velocity || 80) / 220));
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = note.role === 'low_harmony' || note.role === 'harmony' ? 'triangle' : 'sine';
    osc.frequency.value = 440 * Math.pow(2, (midi - 69) / 12);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(velocity, start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, Math.max(start + 0.04, end));
    osc.connect(gain).connect(ctx.destination);
    osc.start(start);
    osc.stop(end + 0.03);
    this.sources.push(osc);
  }

  async play(reference: MidiReferenceData, onEnded?: () => void) {
    this.stop();
    const ctx = this.getCtx();
    await ctx.resume();
    const notes = Array.isArray(reference.analysisJson?.notes) ? reference.analysisJson.notes as MidiReferenceNote[] : [];
    if (!notes.length) return;
    const bpm = Math.max(40, Number(reference.bpm || reference.analysisJson?.bpm || 120));
    const beatSeconds = 60 / bpm;
    const startAt = ctx.currentTime + 0.08;
    const useGm = await this.loadSoundFont(ctx);
    if (useGm && this.synth?.programChange) {
      try { this.synth.programChange(0, 0); } catch { /* noop */ }
    }

    let maxEnd = 0;
    for (const note of notes) {
      const noteStart = startAt + Math.max(0, Number(note.startBeat || 0)) * beatSeconds;
      const noteEnd = noteStart + Math.max(0.06, Number(note.duration || 0.25) * beatSeconds);
      maxEnd = Math.max(maxEnd, noteEnd);
      const midi = Math.max(0, Math.min(127, Math.round(Number(note.midiNote || 60))));
      const velocity = Math.max(1, Math.min(127, Math.round(Number(note.velocity || 80))));
      if (useGm && this.synth?.noteOn) {
        const startDelay = Math.max(0, (noteStart - ctx.currentTime) * 1000);
        const endDelay = Math.max(startDelay + 30, (noteEnd - ctx.currentTime) * 1000);
        this.timers.push(window.setTimeout(() => { try { this.synth?.noteOn(0, midi, velocity); } catch { /* noop */ } }, startDelay));
        this.timers.push(window.setTimeout(() => { try { this.synth?.noteOff(0, midi); } catch { /* noop */ } }, endDelay));
      } else {
        this.scheduleFallback(note, noteStart, noteEnd);
      }
    }
    this.timers.push(window.setTimeout(() => {
      this.stop();
      onEnded?.();
    }, Math.max(120, (maxEnd - ctx.currentTime) * 1000 + 80)));
  }

  stop() {
    for (const timer of this.timers) window.clearTimeout(timer);
    this.timers = [];
    for (const source of this.sources) {
      try { source.stop(); } catch { /* noop */ }
    }
    this.sources = [];
    try { this.synth?.stopAllChannels?.(); } catch { /* noop */ }
  }
}

function categoryLabel(id: string): string {
  return CATEGORY_OPTIONS.find(category => category.value === id)?.label || id;
}

function normalizeSearchText(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '');
}

function compactSearchText(value: string): string {
  return normalizeSearchText(value).replace(/[^a-z0-9\u4e00-\u9fa5]/g, '');
}

function matchesSearch(fields: unknown[], query: string): boolean {
  const normalizedQuery = normalizeSearchText(query.trim());
  const compactQuery = compactSearchText(query.trim());
  if (!normalizedQuery && !compactQuery) return true;

  const text = fields
    .flatMap(field => Array.isArray(field) ? field : [field])
    .filter(field => field !== undefined && field !== null)
    .join(' ');
  const normalizedText = normalizeSearchText(text);
  const compactText = compactSearchText(text);

  return normalizedText.includes(normalizedQuery) || (!!compactQuery && compactText.includes(compactQuery));
}

function styleSearchFields(style: StyleData): string[] {
  return [
    style.id,
    style.name,
    style.description,
    style.parent_style,
    categoryLabel(style.parent_style),
    ...parseArray(style.display_tags),
    ...parseArray(style.mood_tags),
    ...parseArray(style.sound_tags),
    ...parseArray(style.search_aliases),
  ].filter(Boolean);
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

function parseGmPool(value: unknown): GMInstrumentPool {
  const fallback: GMInstrumentPool = { primary: [], harmony: [], texture: [] };
  const raw = typeof value === 'string' && value.trim()
    ? (() => { try { return JSON.parse(value); } catch { return {}; } })()
    : (value && typeof value === 'object' ? value as Partial<GMInstrumentPool> : {});
  const normalizeItems = (items: unknown): GMInstrumentPoolItem[] => Array.isArray(items)
    ? items.map((item): GMInstrumentPoolItem | null => {
      const source = item && typeof item === 'object' ? item as Partial<GMInstrumentPoolItem> : {};
      const option = GM_SELECT_OPTIONS.find(gm => gm.value === Number(source.program));
      if (!option) return null;
      return {
        program: option.value,
        programName: source.programName || option.name,
        family: source.family || option.family,
        weight: Math.max(1, Math.min(100, Number(source.weight || 50))),
        enabled: source.enabled !== false,
        hint: source.hint || '',
      };
    }).filter((item): item is GMInstrumentPoolItem => Boolean(item))
    : [];
  return {
    primary: normalizeItems((raw as Partial<GMInstrumentPool>).primary || fallback.primary),
    harmony: normalizeItems((raw as Partial<GMInstrumentPool>).harmony || fallback.harmony),
    texture: normalizeItems((raw as Partial<GMInstrumentPool>).texture || fallback.texture),
  };
}

function normalizeStyle(style: StyleData): StyleData {
  return {
    ...style,
    recommended_keys: parseArray(style.recommended_keys) as any,
    display_tags: parseArray(style.display_tags),
    mood_tags: parseArray(style.mood_tags),
    sound_tags: parseArray(style.sound_tags),
    search_aliases: parseArray(style.search_aliases),
    gm_instrument_pool: parseGmPool(style.gm_instrument_pool),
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
    gm_instrument_pool: parseGmPool(style.gm_instrument_pool),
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
  const [generatingDraft, setGeneratingDraft] = useState(false);
  const [newStyle, setNewStyle] = useState<Partial<StyleData>>(defaultDraft());
  const [instruments, setInstruments] = useState<Record<string, number | null>>({});
  const [allShots, setAllShots] = useState<OneShotOption[]>([]);
  const [drumTemplates, setDrumTemplates] = useState<DrumTemplateData[]>([]);
  const [drumMidiKits, setDrumMidiKits] = useState<DrumMidiKitData[]>([]);
  const [drumsLoading, setDrumsLoading] = useState(false);
  const [drumMidiKitsLoading, setDrumMidiKitsLoading] = useState(false);
  const [drumMidiUploading, setDrumMidiUploading] = useState(false);
  const [drumEditorOpen, setDrumEditorOpen] = useState(false);
  const [midiReferences, setMidiReferences] = useState<MidiReferenceData[]>([]);
  const [midiReferencesLoading, setMidiReferencesLoading] = useState(false);
  const [midiReferenceUploading, setMidiReferenceUploading] = useState(false);
  const [midiReferenceFile, setMidiReferenceFile] = useState<File | null>(null);
  const [midiReferenceForm, setMidiReferenceForm] = useState({ title: '', key: '', bpm: undefined as number | undefined, bars: undefined as number | undefined });
  const [discoveryTags, setDiscoveryTags] = useState<DiscoveryTag[]>([]);
  const [translation, setTranslation] = useState<{
    field: keyof StyleData;
    label: string;
    source: string;
    result: string;
    loading: boolean;
  } | null>(null);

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

  useEffect(() => {
    loadStyles();
    fetchDiscoveryTags()
      .then(data => setDiscoveryTags(data.tags))
      .catch(() => setDiscoveryTags([]));
  }, []);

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

  useEffect(() => {
    if (!selectedId) {
      setDrumTemplates([]);
      setDrumMidiKits([]);
      return;
    }
    setDrumsLoading(true);
    fetchDrums(selectedId)
      .then(data => setDrumTemplates(data.drums))
      .catch(() => setDrumTemplates([]))
      .finally(() => setDrumsLoading(false));

    setDrumMidiKitsLoading(true);
    fetchDrumMidiKits(selectedId)
      .then(data => setDrumMidiKits(data.kits))
      .catch(() => setDrumMidiKits([]))
      .finally(() => setDrumMidiKitsLoading(false));
  }, [selectedId]);

  const loadMidiReferences = async (styleId: string, subStyleId: string) => {
    setMidiReferencesLoading(true);
    try {
      const data = await fetchMidiReferences(styleId, subStyleId);
      setMidiReferences(data.references);
    } catch {
      setMidiReferences([]);
    } finally {
      setMidiReferencesLoading(false);
    }
  };

  useEffect(() => {
    const selected = styles.find(style => style.id === selectedId);
    if (selected) {
      loadMidiReferences(selected.parent_style, selected.id);
    } else {
      setMidiReferences([]);
    }
  }, [selectedId, styles]);

  const filteredStyles = useMemo(() => {
    const base = styles.filter(style => {
      if (category !== 'all' && style.parent_style !== category) return false;
      if (status === 'active' && !style.is_active) return false;
      if (status === 'inactive' && style.is_active) return false;
      return true;
    });

    const sortStyles = (items: StyleData[]) => items.sort((a, b) => {
      if (a.is_featured !== b.is_featured) return b.is_featured - a.is_featured;
      if ((a.featured_order || 0) !== (b.featured_order || 0)) return (a.featured_order || 0) - (b.featured_order || 0);
      return a.name.localeCompare(b.name);
    });

    if (!query.trim()) return sortStyles(base);

    const docs = base.map(style => {
      const fields = styleSearchFields(style);
      const searchText = fields.join(' ');
      return {
        style,
        id: style.id,
        name: style.name,
        parentStyle: style.parent_style,
        category: categoryLabel(style.parent_style),
        aliases: parseArray(style.search_aliases).join(' '),
        tags: [
          ...parseArray(style.display_tags),
          ...parseArray(style.mood_tags),
          ...parseArray(style.sound_tags),
        ].join(' '),
        searchText,
        compactText: compactSearchText(searchText),
      };
    });

    const fuse = new Fuse(docs, {
      threshold: 0.35,
      ignoreLocation: true,
      minMatchCharLength: 2,
      keys: [
        { name: 'name', weight: 4 },
        { name: 'id', weight: 3 },
        { name: 'compactText', weight: 3 },
        { name: 'aliases', weight: 3 },
        { name: 'tags', weight: 2 },
        { name: 'category', weight: 1.5 },
        { name: 'parentStyle', weight: 1.5 },
        { name: 'searchText', weight: 1 },
      ],
    });

    const result = fuse.search(query.trim()).map(item => item.item.style);
    return result.length ? result : base.filter(style => matchesSearch(styleSearchFields(style), query));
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

  const handleTranslate = async (field: keyof StyleData, label: string, source: string) => {
    if (!source?.trim()) {
      message.warning('当前字段没有可翻译的内容');
      return;
    }
    setTranslation({ field, label, source, result: '', loading: true });
    try {
      const data = await translateText(source);
      setTranslation({ field, label, source, result: data.translation, loading: false });
    } catch (error: any) {
      setTranslation(null);
      message.error(error.message || '翻译失败');
    }
  };

  const handleGenerateDraft = async () => {
    if (!newStyle.id || !newStyle.name || !newStyle.parent_style) {
      message.warning('请先填写 ID、名称和分类');
      return;
    }

    setGeneratingDraft(true);
    try {
      const data = await generateStyleDraft({
        id: newStyle.id,
        name: newStyle.name,
        parent_style: newStyle.parent_style,
        description: newStyle.description || '',
      });
      setNewStyle(prev => ({
        ...prev,
        ...data.draft,
        id: prev.id,
        name: prev.name,
        parent_style: prev.parent_style,
        is_active: prev.is_active ?? 1,
      }));
      message.success(`已生成风格草稿：${data.model}`);
    } catch (error: any) {
      message.error(error.message || '生成风格草稿失败');
    } finally {
      setGeneratingDraft(false);
    }
  };

  const closeDrumEditor = () => {
    setDrumEditorOpen(false);
    if (!draft) return;
    setDrumsLoading(true);
    fetchDrums(draft.id)
      .then(data => setDrumTemplates(data.drums))
      .catch(() => setDrumTemplates([]))
      .finally(() => setDrumsLoading(false));
  };

  const reloadDrumMidiKits = async () => {
    if (!draft?.id) return;
    setDrumMidiKitsLoading(true);
    try {
      const data = await fetchDrumMidiKits(draft.id);
      setDrumMidiKits(data.kits);
    } catch {
      setDrumMidiKits([]);
    } finally {
      setDrumMidiKitsLoading(false);
    }
  };

  const handleCreateDrumMidiKit = async () => {
    if (!draft?.id) return;
    try {
      const data = await createDrumMidiKit(draft.id, `${draft.name} Drum Kit ${drumMidiKits.length + 1}`);
      setDrumMidiKits(prev => [data.kit, ...prev]);
      message.success('已创建鼓组 MIDI 套件');
    } catch (error: any) {
      message.error(error.message || '创建鼓组 MIDI 套件失败');
    }
  };

  const handleUpdateDrumMidiKit = async (kit: DrumMidiKitData, patch: Partial<DrumMidiKitData>) => {
    try {
      const data = await updateDrumMidiKit(kit.id, patch);
      setDrumMidiKits(prev => prev.map(item => item.id === kit.id ? data.kit : item));
    } catch (error: any) {
      message.error(error.message || '更新鼓组 MIDI 套件失败');
    }
  };

  const handleDeleteDrumMidiKit = async (kit: DrumMidiKitData) => {
    try {
      await deleteDrumMidiKit(kit.id);
      setDrumMidiKits(prev => prev.filter(item => item.id !== kit.id));
      message.success('已删除鼓组 MIDI 套件');
    } catch (error: any) {
      message.error(error.message || '删除鼓组 MIDI 套件失败');
    }
  };

  const handleUploadDrumMidiPart = async (kit: DrumMidiKitData, instrument: string, file: File) => {
    const form = new FormData();
    form.append('file', file);
    form.append('instrument', instrument);
    setDrumMidiUploading(true);
    try {
      await uploadDrumMidiPart(kit.id, form);
      await reloadDrumMidiKits();
      message.success('鼓组 MIDI part 已解析并保存');
    } catch (error: any) {
      message.error(error.message || '上传鼓组 MIDI part 失败');
    } finally {
      setDrumMidiUploading(false);
    }
  };

  const handleDeleteDrumMidiPart = async (partId: string) => {
    try {
      await deleteDrumMidiPart(partId);
      await reloadDrumMidiKits();
      message.success('已删除鼓组 MIDI part');
    } catch (error: any) {
      message.error(error.message || '删除鼓组 MIDI part 失败');
    }
  };

  const handleUploadMidiReference = async () => {
    if (!midiReferenceFile) {
      message.warning('请先选择 MIDI 文件');
      return;
    }
    if (!draft?.id || !draft.parent_style) {
      message.warning('请先选择风格');
      return;
    }

    const form = new FormData();
    form.append('file', midiReferenceFile);
    form.append('styleId', draft.parent_style);
    form.append('subStyleId', draft.id);
    if (midiReferenceForm.title.trim()) form.append('title', midiReferenceForm.title.trim());
    if (midiReferenceForm.key.trim()) form.append('key', midiReferenceForm.key.trim());
    if (midiReferenceForm.bpm) form.append('bpm', String(midiReferenceForm.bpm));
    if (midiReferenceForm.bars) form.append('bars', String(midiReferenceForm.bars));
    form.append('quality', 'curated');
    form.append('enabled', 'true');

    setMidiReferenceUploading(true);
    try {
      await uploadMidiReference(form);
      message.success('参考 MIDI 已解析并保存');
      setMidiReferenceFile(null);
      setMidiReferenceForm({ title: '', key: '', bpm: undefined, bars: undefined });
      await loadMidiReferences(draft.parent_style, draft.id);
    } catch (error: any) {
      message.error(error.message || '上传参考 MIDI 失败');
    } finally {
      setMidiReferenceUploading(false);
    }
  };

  const handleToggleMidiReference = async (reference: MidiReferenceData, enabled: boolean) => {
    try {
      const data = await updateMidiReference(reference.id, { enabled });
      setMidiReferences(prev => prev.map(item => item.id === reference.id ? data.reference : item));
    } catch (error: any) {
      message.error(error.message || '更新参考 MIDI 失败');
    }
  };

  const handleUpdateMidiReference = async (reference: MidiReferenceData, patch: Partial<MidiReferenceData>) => {
    try {
      const data = await updateMidiReference(reference.id, patch);
      setMidiReferences(prev => prev.map(item => item.id === reference.id ? data.reference : item));
    } catch (error: any) {
      message.error(error.message || '更新参考 MIDI 失败');
    }
  };

  const handleDeleteMidiReference = async (reference: MidiReferenceData) => {
    try {
      await deleteMidiReference(reference.id);
      setMidiReferences(prev => prev.filter(item => item.id !== reference.id));
      message.success('已删除参考 MIDI');
    } catch (error: any) {
      message.error(error.message || '删除参考 MIDI 失败');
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
                { key: 'basic', label: '基础信息与参数', children: <BasicParamsTab draft={draft} updateDraft={updateDraft} onTranslate={handleTranslate} /> },
                { key: 'music', label: '音乐特征', children: <MusicTab draft={draft} updateDraft={updateDraft} onTranslate={handleTranslate} /> },
                { key: 'discovery', label: '前台展示', children: <DiscoveryTab draft={draft} updateDraft={updateDraft} discoveryTags={discoveryTags} /> },
                { key: 'sound', label: '音色池与鼓组', children: <SoundTab draft={draft} instruments={instruments} setInstruments={setInstruments} allShots={allShots} drums={drumTemplates} drumMidiKits={drumMidiKits} drumsLoading={drumsLoading || drumMidiKitsLoading} drumMidiUploading={drumMidiUploading} onOpenDrums={() => setDrumEditorOpen(true)} onCreateDrumMidiKit={handleCreateDrumMidiKit} onUpdateDrumMidiKit={handleUpdateDrumMidiKit} onDeleteDrumMidiKit={handleDeleteDrumMidiKit} onUploadDrumMidiPart={handleUploadDrumMidiPart} onDeleteDrumMidiPart={handleDeleteDrumMidiPart} /> },
                { key: 'midi-references', label: '参考 MIDI', children: <MidiReferenceTab draft={draft} references={midiReferences} loading={midiReferencesLoading} uploading={midiReferenceUploading} form={midiReferenceForm} setForm={setMidiReferenceForm} file={midiReferenceFile} setFile={setMidiReferenceFile} onUpload={handleUploadMidiReference} onToggle={handleToggleMidiReference} onUpdate={handleUpdateMidiReference} onDelete={handleDeleteMidiReference} /> },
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
        <div className="style-manager__ai-draft">
          <div>
            <strong>AI 自动补全</strong>
            <span>根据 ID、名称、分类和描述生成参数、音乐特征、标签和搜索别名。</span>
          </div>
          <Button
            icon={<Icon icon="mdi:sparkles" />}
            loading={generatingDraft}
            onClick={handleGenerateDraft}
          >
            AI 自动补全
          </Button>
        </div>
        <FormGrid>
          <Field label="ID"><Input value={newStyle.id} onChange={e => setNewStyle(prev => ({ ...prev, id: e.target.value }))} placeholder="cloud-rap" /></Field>
          <Field label="名称"><Input value={newStyle.name} onChange={e => setNewStyle(prev => ({ ...prev, name: e.target.value }))} placeholder="Cloud Rap" /></Field>
          <Field label="分类"><Select value={newStyle.parent_style} onChange={value => setNewStyle(prev => ({ ...prev, parent_style: value }))} options={CATEGORY_OPTIONS} /></Field>
          <Field label="启用"><Switch checked={!!newStyle.is_active} onChange={checked => setNewStyle(prev => ({ ...prev, is_active: checked ? 1 : 0 }))} /></Field>
          <Field label="描述" full><Input.TextArea value={newStyle.description} onChange={e => setNewStyle(prev => ({ ...prev, description: e.target.value }))} rows={3} /></Field>
        </FormGrid>
        {(newStyle.harmonic_character || newStyle.display_tags || newStyle.search_aliases) && (
          <div className="style-manager__ai-draft-preview">
            <div>
              <strong>BPM</strong>
              <span>{newStyle.bpm_default} ({newStyle.bpm_min}-{newStyle.bpm_max})</span>
            </div>
            <div>
              <strong>展示标签</strong>
              <span>{parseArray(newStyle.display_tags).join(', ') || '-'}</span>
            </div>
            <div>
              <strong>氛围标签</strong>
              <span>{parseArray(newStyle.mood_tags).join(', ') || '-'}</span>
            </div>
            <div>
              <strong>声音标签</strong>
              <span>{parseArray(newStyle.sound_tags).join(', ') || '-'}</span>
            </div>
            <div>
              <strong>搜索别名</strong>
              <span>{parseArray(newStyle.search_aliases).join(', ') || '-'}</span>
            </div>
          </div>
        )}
      </Modal>

      <Modal
        title={`翻译：${translation?.label || ''}`}
        open={!!translation}
        onCancel={() => setTranslation(null)}
        confirmLoading={translation?.loading}
        okText="替换当前字段"
        cancelText="关闭"
        okButtonProps={{ disabled: !translation?.result || translation?.loading }}
        onOk={() => {
          if (!translation?.result) return;
          updateDraft({ [translation.field]: translation.result } as Partial<StyleData>);
          setTranslation(null);
          message.success('已替换当前字段');
        }}
      >
        <div className="style-manager__translate">
          <div>
            <span>原文</span>
            <pre>{translation?.source}</pre>
          </div>
          <div>
            <span>译文</span>
            <pre>{translation?.loading ? '正在翻译...' : translation?.result}</pre>
          </div>
          <Button
            disabled={!translation?.result || translation?.loading}
            onClick={() => {
              navigator.clipboard?.writeText(translation?.result || '');
              message.success('已复制译文');
            }}
          >
            复制译文
          </Button>
        </div>
      </Modal>

      <Modal
        className="style-manager__drum-modal"
        wrapClassName="style-manager__drum-modal-wrap"
        title={draft ? `鼓组编排：${draft.name}` : '鼓组编排'}
        open={drumEditorOpen}
        onCancel={closeDrumEditor}
        footer={null}
        width="100vw"
        centered={false}
        destroyOnHidden
      >
        {draft && <DrumEditor embeddedStyleId={draft.id} lockStyle />}
      </Modal>
    </div>
  );
}

function FormGrid({ children }: { children: React.ReactNode }) {
  return <div className="style-manager__form-grid">{children}</div>;
}

function Field({
  label,
  children,
  full = false,
  onTranslate,
}: {
  label: string;
  children: React.ReactNode;
  full?: boolean;
  onTranslate?: () => void;
}) {
  return (
    <label className={full ? 'style-manager__field style-manager__field--full' : 'style-manager__field'}>
      <span>
        {label}
        {onTranslate && (
          <button type="button" className="style-manager__translate-btn" onClick={event => { event.preventDefault(); onTranslate(); }}>
            <Icon icon="mdi:translate" />
            翻译
          </button>
        )}
      </span>
      {children}
    </label>
  );
}

function BasicTab({
  draft,
  updateDraft,
  onTranslate,
}: {
  draft: StyleData;
  updateDraft: (patch: Partial<StyleData>) => void;
  onTranslate: (field: keyof StyleData, label: string, source: string) => void;
}) {
  return (
    <FormGrid>
      <Field label="名称"><Input value={draft.name} onChange={e => updateDraft({ name: e.target.value })} /></Field>
      <Field label="分类"><Select value={draft.parent_style} onChange={value => updateDraft({ parent_style: value })} options={CATEGORY_OPTIONS} /></Field>
      <Field label="前台启用"><Switch checked={!!draft.is_active} onChange={checked => updateDraft({ is_active: checked ? 1 : 0 })} /></Field>
      <Field label="描述" full onTranslate={() => onTranslate('description', '描述', draft.description || '')}><Input.TextArea value={draft.description || ''} onChange={e => updateDraft({ description: e.target.value })} rows={4} /></Field>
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

function BasicParamsTab({
  draft,
  updateDraft,
  onTranslate,
}: {
  draft: StyleData;
  updateDraft: (patch: Partial<StyleData>) => void;
  onTranslate: (field: keyof StyleData, label: string, source: string) => void;
}) {
  return (
    <div className="style-manager__stack">
      <BasicTab draft={draft} updateDraft={updateDraft} onTranslate={onTranslate} />
      <ParamsTab draft={draft} updateDraft={updateDraft} />
    </div>
  );
}

function MusicTab({
  draft,
  updateDraft,
  onTranslate,
}: {
  draft: StyleData;
  updateDraft: (patch: Partial<StyleData>) => void;
  onTranslate: (field: keyof StyleData, label: string, source: string) => void;
}) {
  return (
    <>
    <FormGrid>
      <Field label="和声特征" full onTranslate={() => onTranslate('harmonic_character', '和声特征', draft.harmonic_character || '')}><Input.TextArea value={draft.harmonic_character || ''} onChange={e => updateDraft({ harmonic_character: e.target.value })} rows={5} /></Field>
      <Field label="旋律特征" full onTranslate={() => onTranslate('melodic_character', '旋律特征', draft.melodic_character || '')}><Input.TextArea value={draft.melodic_character || ''} onChange={e => updateDraft({ melodic_character: e.target.value })} rows={5} /></Field>
      <Field label="低频 / 808 特征" full onTranslate={() => onTranslate('bass_character', '低频 / 808 特征', draft.bass_character || '')}><Input.TextArea value={draft.bass_character || ''} onChange={e => updateDraft({ bass_character: e.target.value })} rows={5} /></Field>
      <Field label="鼓组特征" full onTranslate={() => onTranslate('drum_character', '鼓组特征', draft.drum_character || '')}><Input.TextArea value={draft.drum_character || ''} onChange={e => updateDraft({ drum_character: e.target.value })} rows={5} /></Field>
      <Field label="制作建议" full onTranslate={() => onTranslate('production_notes', '制作建议', draft.production_notes || '')}><Input.TextArea value={draft.production_notes || ''} onChange={e => updateDraft({ production_notes: e.target.value })} rows={5} /></Field>
      <Field label="乐器建议 / Instrument-first 指令" full onTranslate={() => onTranslate('instrument_guidance', '乐器建议 / Instrument-first 指令', draft.instrument_guidance || '')}><Input.TextArea value={draft.instrument_guidance || ''} onChange={e => updateDraft({ instrument_guidance: e.target.value })} rows={8} /></Field>
    </FormGrid>
    <GmPoolTab draft={draft} updateDraft={updateDraft} />
    </>
  );
}

function GmPoolTab({
  draft,
  updateDraft,
}: {
  draft: StyleData;
  updateDraft: (patch: Partial<StyleData>) => void;
}) {
  const pool = parseGmPool(draft.gm_instrument_pool);
  const updatePool = (role: GMInstrumentPoolRole, items: GMInstrumentPoolItem[]) => {
    updateDraft({ gm_instrument_pool: { ...pool, [role]: items } });
  };
  const addItem = (role: GMInstrumentPoolRole) => {
    const option = GM_SELECT_OPTIONS.find(gm => !pool[role].some(item => item.program === gm.value)) || GM_SELECT_OPTIONS[0];
    updatePool(role, [
      ...pool[role],
      {
        program: option.value,
        programName: option.name,
        family: option.family,
        weight: 50,
        enabled: true,
        hint: '',
      },
    ]);
  };
  const updateItem = (role: GMInstrumentPoolRole, index: number, patch: Partial<GMInstrumentPoolItem>) => {
    updatePool(role, pool[role].map((item, itemIndex) => {
      if (itemIndex !== index) return item;
      const next = { ...item, ...patch };
      const option = GM_SELECT_OPTIONS.find(gm => gm.value === next.program);
      return option
        ? { ...next, programName: option.name, family: next.family || option.family }
        : next;
    }));
  };
  const removeItem = (role: GMInstrumentPoolRole, index: number) => {
    updatePool(role, pool[role].filter((_, itemIndex) => itemIndex !== index));
  };

  return (
    <div className="style-manager__gm-pool">
      {GM_POOL_ROLES.map(role => (
        <section key={role.key} className="style-manager__gm-pool-section">
          <div className="style-manager__gm-pool-head">
            <span><Icon icon={role.icon} />{role.label}</span>
            <Button size="small" icon={<Icon icon="mdi:plus" />} onClick={() => addItem(role.key)}>添加</Button>
          </div>
          <div className="style-manager__gm-pool-list">
            {pool[role.key].map((item, index) => (
              <div key={`${role.key}-${item.program}-${index}`} className="style-manager__gm-pool-row">
                <Select
                  showSearch
                  value={item.program}
                  options={GM_SELECT_OPTIONS}
                  optionFilterProp="label"
                  onChange={program => updateItem(role.key, index, { program, programName: GM_SELECT_OPTIONS.find(gm => gm.value === program)?.name || item.programName, family: GM_SELECT_OPTIONS.find(gm => gm.value === program)?.family || item.family })}
                />
                <Input value={item.family} onChange={event => updateItem(role.key, index, { family: event.target.value })} placeholder="family" />
                <InputNumber value={item.weight} min={1} max={100} onChange={value => updateItem(role.key, index, { weight: Number(value || 50) })} />
                <Input value={item.hint} onChange={event => updateItem(role.key, index, { hint: event.target.value })} placeholder="生成提示，如 dark bell hook" />
                <Switch checked={item.enabled !== false} onChange={checked => updateItem(role.key, index, { enabled: checked })} />
                <Button danger size="small" icon={<Icon icon="mdi:trash-can-outline" />} onClick={() => removeItem(role.key, index)} />
              </div>
            ))}
            {pool[role.key].length === 0 && <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="暂未配置 GM 音色" />}
          </div>
        </section>
      ))}
    </div>
  );
}

function DiscoveryTab({
  draft,
  updateDraft,
  discoveryTags,
}: {
  draft: StyleData;
  updateDraft: (patch: Partial<StyleData>) => void;
  discoveryTags: DiscoveryTag[];
}) {
  const moodOptions = discoveryTags
    .filter(tag => tag.type === 'mood')
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map(tag => ({ label: tag.label, value: tag.id }));
  const soundOptions = discoveryTags
    .filter(tag => tag.type === 'sound')
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map(tag => ({ label: tag.label, value: tag.id }));
  const displayOptions = discoveryTags
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map(tag => ({ label: tag.label, value: tag.id }));

  return (
    <FormGrid>
      <Field label="推荐起点置顶"><Switch checked={!!draft.is_featured} onChange={checked => updateDraft({ is_featured: checked ? 1 : 0 })} /></Field>
      <Field label="置顶排序"><InputNumber value={draft.featured_order} onChange={value => updateDraft({ featured_order: Number(value || 0) })} min={0} /></Field>
      <Field label="卡片短描述" full><Input.TextArea value={draft.card_description || ''} onChange={e => updateDraft({ card_description: e.target.value })} rows={2} maxLength={255} showCount /></Field>
      <Field label="展示标签" full><Select mode="tags" value={parseArray(draft.display_tags)} onChange={value => updateDraft({ display_tags: value })} options={displayOptions} /></Field>
      <Field label="氛围标签" full><Select mode="multiple" value={parseArray(draft.mood_tags)} onChange={value => updateDraft({ mood_tags: value })} options={moodOptions} /></Field>
      <Field label="声音标签" full><Select mode="multiple" value={parseArray(draft.sound_tags)} onChange={value => updateDraft({ sound_tags: value })} options={soundOptions} /></Field>
      <Field label="搜索别名" full><Select mode="tags" value={parseArray(draft.search_aliases)} onChange={value => updateDraft({ search_aliases: value })} placeholder="playboi carti, sad guitar, pluggnb..." /></Field>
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

function SoundTab({
  draft,
  instruments,
  setInstruments,
  allShots,
  drums,
  drumMidiKits,
  drumsLoading,
  drumMidiUploading,
  onOpenDrums,
  onCreateDrumMidiKit,
  onUpdateDrumMidiKit,
  onDeleteDrumMidiKit,
  onUploadDrumMidiPart,
  onDeleteDrumMidiPart,
}: {
  draft: StyleData;
  instruments: Record<string, number | null>;
  setInstruments: React.Dispatch<React.SetStateAction<Record<string, number | null>>>;
  allShots: OneShotOption[];
  drums: DrumTemplateData[];
  drumMidiKits: DrumMidiKitData[];
  drumsLoading: boolean;
  drumMidiUploading: boolean;
  onOpenDrums: () => void;
  onCreateDrumMidiKit: () => void;
  onUpdateDrumMidiKit: (kit: DrumMidiKitData, patch: Partial<DrumMidiKitData>) => void;
  onDeleteDrumMidiKit: (kit: DrumMidiKitData) => void;
  onUploadDrumMidiPart: (kit: DrumMidiKitData, instrument: string, file: File) => void;
  onDeleteDrumMidiPart: (partId: string) => void;
}) {
  return (
    <div className="style-manager__stack">
      <InstrumentTab instruments={instruments} setInstruments={setInstruments} allShots={allShots} />
      <DrumSummaryTab draft={draft} drums={drums} loading={drumsLoading} onOpen={onOpenDrums} />
      <DrumMidiKitPanel
        styleId={draft.id}
        kits={drumMidiKits}
        loading={drumsLoading}
        uploading={drumMidiUploading}
        onCreate={onCreateDrumMidiKit}
        onUpdate={onUpdateDrumMidiKit}
        onDelete={onDeleteDrumMidiKit}
        onUploadPart={onUploadDrumMidiPart}
        onDeletePart={onDeleteDrumMidiPart}
      />
    </div>
  );
}

const DRUM_MIDI_INSTRUMENT_OPTIONS = [
  'kick',
  '808',
  'snare',
  'clap',
  'hihat',
  'oh',
  'crash',
  'perc',
  'percussion',
  'tom',
  'ride',
  'rimshot',
  'tambourine',
  'shaker',
  'rim',
  'cowbell',
];

function DrumMidiKitPanel({
  styleId,
  kits,
  loading,
  uploading,
  onCreate,
  onUpdate,
  onDelete,
  onUploadPart,
  onDeletePart,
}: {
  styleId: string;
  kits: DrumMidiKitData[];
  loading: boolean;
  uploading: boolean;
  onCreate: () => void;
  onUpdate: (kit: DrumMidiKitData, patch: Partial<DrumMidiKitData>) => void;
  onDelete: (kit: DrumMidiKitData) => void;
  onUploadPart: (kit: DrumMidiKitData, instrument: string, file: File) => void;
  onDeletePart: (partId: string) => void;
}) {
  const machineRef = useRef<DrumMachine | null>(null);
  const [uploadInstrument, setUploadInstrument] = useState<Record<string, string>>({});
  const [detail, setDetail] = useState<DrumMidiPartData | null>(null);
  const [previewingKitId, setPreviewingKitId] = useState<string | null>(null);
  const [previewLoadingKitId, setPreviewLoadingKitId] = useState<string | null>(null);

  useEffect(() => () => {
    machineRef.current?.stop();
  }, []);

  const sampleRoleForPart = (instrument: string) => {
    if (instrument === 'perc' || instrument === 'rim') return 'percussion';
    return instrument;
  };

  const formatDrumDsl = (part: DrumMidiPartData): string[] => {
    return (part.notesJson || []).slice(0, 160).map(note => {
      const bar = Math.floor(note.beat / 4) + 1;
      const beat = (note.beat % 4).toFixed(2);
      return `${bar}.${beat}:${part.instrument}@C5:${note.duration}:${note.velocity}`;
    });
  };

  const handlePreviewKit = async (kit: DrumMidiKitData) => {
    if (previewingKitId === kit.id) {
      machineRef.current?.stop();
      setPreviewingKitId(null);
      return;
    }
    if (kit.parts.length === 0) {
      message.warning('这套鼓组还没有可试听的 MIDI part');
      return;
    }

    setPreviewLoadingKitId(kit.id);
    try {
      const machine = machineRef.current || new DrumMachine();
      machineRef.current = machine;
      machine.stop();
      const hasKit = await loadDrumKitForStyle(machine, styleId);
      if (!hasKit) {
        message.warning('未找到可试听的鼓组音色，请先在音色池或默认音色中配置鼓组音色');
        return;
      }
      const bpm = Math.max(40, kit.parts[0]?.bpm || 120);
      const maxBars = Math.max(1, ...kit.parts.map(part => part.bars || 1));
      machine.setBpm(bpm);
      machine.setTotalSteps(maxBars * 16);
      machine.setLoop(false);
      machine.onStep(step => setPreviewingKitId(step >= 0 ? kit.id : null));
      setPreviewingKitId(kit.id);
      machine.playPattern(kit.parts.map(part => ({
        instrument: sampleRoleForPart(part.instrument),
        steps: (part.notesJson || []).map(note => ({
          pos: note.beat * 4,
          vel: note.velocity,
        })),
      })));
    } catch {
      message.error('鼓组 MIDI 套件试听失败');
    } finally {
      setPreviewLoadingKitId(null);
    }
  };

  return (
    <div className="style-manager__drum-midi">
      <div className="style-manager__drum-summary-head">
        <div>
          <Text type="secondary">鼓组 MIDI 套件</Text>
          <h3>上传 DAW 里做好的 kick / 808 / snare / hihat MIDI loop</h3>
        </div>
        <Button type="primary" icon={<Icon icon="mdi:plus" />} onClick={onCreate}>
          新建套件
        </Button>
      </div>

      {kits.length === 0 ? (
        <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={loading ? '正在加载鼓组 MIDI 套件' : '还没有鼓组 MIDI 套件，旧步进鼓组会继续作为 fallback'} />
      ) : (
        <Collapse
          className="style-manager__drum-midi-list"
          items={kits.map(kit => ({
            key: kit.id,
            label: (
              <Space wrap>
                <strong>{kit.name}</strong>
                <Tag color={kit.enabled ? 'green' : 'default'}>{kit.enabled ? '启用' : '停用'}</Tag>
                <Tag color="blue">{kit.parts.length} parts</Tag>
                <Tag>{kit.rating} 星</Tag>
              </Space>
            ),
            extra: (
              <Space onClick={event => event.stopPropagation()}>
                <Button
                  size="small"
                  icon={<Icon icon={previewingKitId === kit.id ? 'mdi:stop-circle-outline' : 'mdi:play-circle-outline'} />}
                  loading={previewLoadingKitId === kit.id}
                  onClick={() => handlePreviewKit(kit)}
                >
                  {previewingKitId === kit.id ? '停止' : '试听'}
                </Button>
                <Switch size="small" checked={kit.enabled} onChange={checked => onUpdate(kit, { enabled: checked })} />
                <Popconfirm title="删除这套鼓组 MIDI？" onConfirm={() => onDelete(kit)} okText="删除" cancelText="取消">
                  <Button size="small" danger icon={<Icon icon="mdi:delete-outline" />} />
                </Popconfirm>
              </Space>
            ),
            children: (
              <div className="style-manager__drum-midi-kit">
                <FormGrid>
                  <Field label="套件名称">
                    <Input value={kit.name} onChange={event => onUpdate(kit, { name: event.target.value })} />
                  </Field>
                  <Field label="Rating">
                    <InputNumber min={1} max={5} value={kit.rating} onChange={value => onUpdate(kit, { rating: Number(value || 4) })} />
                  </Field>
                  <Field label="备注">
                    <Input value={kit.notes || ''} onChange={event => onUpdate(kit, { notes: event.target.value })} placeholder="可写这套鼓的感觉或适用场景" />
                  </Field>
                </FormGrid>

                <div className="style-manager__drum-midi-upload">
                  <div className="style-manager__drum-midi-upload-head">
                    <Text type="secondary">选择鼓件</Text>
                    <Select
                      value={uploadInstrument[kit.id] || 'kick'}
                      onChange={value => setUploadInstrument(prev => ({ ...prev, [kit.id]: value }))}
                      options={DRUM_MIDI_INSTRUMENT_OPTIONS.map(value => ({ label: value, value }))}
                      style={{ width: 160 }}
                    />
                  </div>
                  <Upload.Dragger
                    accept=".mid,.midi"
                    maxCount={1}
                    fileList={[]}
                    beforeUpload={file => {
                      onUploadPart(kit, uploadInstrument[kit.id] || 'kick', file as File);
                      return false;
                    }}
                  >
                    <p className="ant-upload-drag-icon"><Icon icon="mdi:file-music-outline" /></p>
                    <p className="ant-upload-text">{uploading ? '正在解析并保存...' : '点击或拖拽鼓组 MIDI 到这里'}</p>
                    <p className="ant-upload-hint">支持 kick、808、snare、hihat roll、open hat、crash、perc 等 MIDI loop，上传后会写入数据库。</p>
                  </Upload.Dragger>
                </div>

                <Table
                  size="small"
                  rowKey="id"
                  pagination={false}
                  dataSource={kit.parts}
                  onRow={part => ({ onClick: () => setDetail(part) })}
                  columns={[
                    { title: 'Part', dataIndex: 'instrument', width: 120, render: value => <Tag color="cyan">{value}</Tag> },
                    { title: 'BPM', dataIndex: 'bpm', width: 80 },
                    { title: 'Bars', dataIndex: 'bars', width: 80 },
                    { title: 'Notes', dataIndex: 'noteCount', width: 90 },
                    { title: '目标音高', dataIndex: 'targetMidiNote', width: 100, render: value => `C5 / ${value}` },
                    { title: 'File', dataIndex: 'originalFileName', render: value => <Text type="secondary" ellipsis>{value}</Text> },
                    {
                      title: '',
                      width: 70,
                      render: (_, part) => (
                        <Space onClick={event => event.stopPropagation()}>
                          <Popconfirm title="删除这个 MIDI part？" onConfirm={() => onDeletePart(part.id)} okText="删除" cancelText="取消">
                            <Button size="small" danger icon={<Icon icon="mdi:delete-outline" />} />
                          </Popconfirm>
                        </Space>
                      ),
                    },
                  ]}
                />
              </div>
            ),
          }))}
        />
      )}

      <Alert
        type="info"
        showIcon
        message="生成完整 Beat 时会优先随机选择一套启用且 curated 的鼓组 MIDI；如果没有可用套件，则继续使用上面的步进鼓组编排。"
      />

      <Drawer
        title={detail ? `${detail.instrument} · ${detail.originalFileName}` : 'Drum MIDI Part'}
        open={!!detail}
        width={640}
        onClose={() => setDetail(null)}
      >
        {detail && (
          <div className="style-manager__drum-midi-detail">
            <Space wrap>
              <Tag color="cyan">{detail.instrument}</Tag>
              <Tag>BPM {detail.bpm}</Tag>
              <Tag>{detail.bars} bars</Tag>
              <Tag>{detail.noteCount} notes</Tag>
              <Tag>C5 / MIDI {detail.targetMidiNote}</Tag>
            </Space>
            {detail.warnings?.length > 0 && (
              <Alert type="warning" showIcon message={detail.warnings.join('；')} />
            )}
            <div>
              <Text type="secondary">Pattern Card</Text>
              <pre>{detail.patternCard || '-'}</pre>
            </div>
            <div>
              <Text type="secondary">Drum DSL</Text>
              <pre>{formatDrumDsl(detail).join('\n') || '-'}</pre>
            </div>
          </div>
        )}
      </Drawer>
    </div>
  );
}

function referenceRoleSummary(reference: MidiReferenceData): string {
  const notes = Array.isArray(reference.analysisJson?.notes) ? reference.analysisJson.notes as MidiReferenceNote[] : [];
  const counts = new Map<string, number>();
  for (const note of notes) {
    if (!note.role) continue;
    counts.set(note.role, (counts.get(note.role) || 0) + 1);
  }
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([role, count]) => `${role} ${count}`)
    .join(' / ') || '-';
}

function referenceNoteCount(reference: MidiReferenceData): number {
  return Number(reference.analysisJson?.noteCount || reference.melodyDsl.length || 0);
}

function referenceLayout(reference: MidiReferenceData): string {
  return String(reference.layout || reference.analysisJson?.layout || '-');
}

function MidiReferenceTab({
  draft,
  references,
  loading,
  uploading,
  form,
  setForm,
  file,
  setFile,
  onUpload,
  onToggle,
  onUpdate,
  onDelete,
}: {
  draft: StyleData;
  references: MidiReferenceData[];
  loading: boolean;
  uploading: boolean;
  form: { title: string; key: string; bpm: number | undefined; bars: number | undefined };
  setForm: React.Dispatch<React.SetStateAction<{ title: string; key: string; bpm: number | undefined; bars: number | undefined }>>;
  file: File | null;
  setFile: React.Dispatch<React.SetStateAction<File | null>>;
  onUpload: () => void;
  onToggle: (reference: MidiReferenceData, enabled: boolean) => void;
  onUpdate: (reference: MidiReferenceData, patch: Partial<MidiReferenceData>) => void;
  onDelete: (reference: MidiReferenceData) => void;
}) {
  const playerRef = useRef<MidiReferencePreviewPlayer | null>(null);
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [detail, setDetail] = useState<MidiReferenceData | null>(null);

  useEffect(() => () => {
    playerRef.current?.stop();
  }, []);

  useEffect(() => {
    playerRef.current?.stop();
    setPlayingId(null);
  }, [draft.id]);

  useEffect(() => {
    if (!detail) return;
    const next = references.find(reference => reference.id === detail.id);
    if (next && next !== detail) setDetail(next);
  }, [detail, references]);

  const handlePreview = async (reference: MidiReferenceData) => {
    const player = playerRef.current || new MidiReferencePreviewPlayer();
    playerRef.current = player;
    if (playingId === reference.id) {
      player.stop();
      setPlayingId(null);
      return;
    }
    setPlayingId(reference.id);
    try {
      await player.play(reference, () => setPlayingId(current => current === reference.id ? null : current));
    } catch {
      setPlayingId(null);
      message.error('参考 MIDI 试听失败');
    }
  };

  return (
    <div className="style-manager__reference-panel" aria-busy={loading}>
      <Alert
        type="info"
        showIcon
        message={`当前风格：${draft.parent_style} / ${draft.id}`}
        description="上传后会自动识别标题、Key、BPM、bar 数和 noteDsl。只有 enabled=true 且 quality=curated 的参考 MIDI 会进入 Beat 灵感的 reference prompt。"
      />

      <Upload.Dragger
        accept=".mid,.midi"
        maxCount={1}
        fileList={file ? [{ uid: '-1', name: file.name, status: 'done' as const }] : []}
        beforeUpload={nextFile => {
          setFile(nextFile as File);
          if (!form.title.trim()) {
            setForm(prev => ({ ...prev, title: (nextFile as File).name.replace(/\.(mid|midi)$/i, '') }));
          }
          return false;
        }}
        onRemove={() => {
          setFile(null);
        }}
      >
        <p className="ant-upload-drag-icon"><Icon icon="mdi:file-music-outline" /></p>
        <p className="ant-upload-text">点击或拖拽 MIDI 文件到这里</p>
        <p className="ant-upload-hint">Key / BPM / bar 数会优先自动识别；需要覆盖时再展开高级选项。</p>
      </Upload.Dragger>

      <Collapse
        size="small"
        ghost
        items={[{
          key: 'advanced',
          label: '高级覆盖项',
          children: (
            <FormGrid>
              <Field label="标题"><Input value={form.title} onChange={event => setForm(prev => ({ ...prev, title: event.target.value }))} placeholder="留空则使用文件名" /></Field>
              <Field label="Key"><Input value={form.key} onChange={event => setForm(prev => ({ ...prev, key: event.target.value }))} placeholder="自动识别失败时填写，例如 F minor" /></Field>
              <Field label="BPM"><InputNumber value={form.bpm} onChange={value => setForm(prev => ({ ...prev, bpm: value ? Number(value) : undefined }))} min={40} max={240} /></Field>
              <Field label="Bars"><InputNumber value={form.bars} onChange={value => setForm(prev => ({ ...prev, bars: value ? Number(value) : undefined }))} min={1} max={32} /></Field>
            </FormGrid>
          ),
        }]}
      />

      <Space wrap>
        <Button type="primary" icon={<Icon icon="mdi:upload" />} loading={uploading} disabled={!file} onClick={onUpload}>
          上传并解析
        </Button>
        <Tag color="blue">{references.length} 条参考 MIDI</Tag>
        <Tag color="green">{references.filter(reference => reference.enabled && reference.quality === 'curated' && reference.approved !== false && (reference.rating || 4) >= 4).length} 条会进入 Prompt</Tag>
      </Space>

      <Table
        rowKey="id"
        size="middle"
        loading={loading}
        dataSource={references}
        pagination={{ pageSize: 8, hideOnSinglePage: true }}
        columns={[
          {
            title: '',
            width: 48,
            render: (_, reference) => (
              <Button
                size="small"
                icon={<Icon icon={playingId === reference.id ? 'mdi:pause' : 'mdi:play'} />}
                onClick={() => handlePreview(reference)}
              />
            ),
          },
          { title: '标题', dataIndex: 'title', render: (value, reference) => <Button type="link" onClick={() => setDetail(reference)}>{value}</Button> },
          { title: 'Key', dataIndex: 'key', width: 100 },
          { title: 'BPM', dataIndex: 'bpm', width: 80 },
          { title: 'Bars', dataIndex: 'bars', width: 80 },
          { title: '音符', width: 80, render: (_, reference) => referenceNoteCount(reference) },
          { title: 'Loop Type', width: 150, render: (_, reference) => <Tag color="purple">{reference.loopType || 'unknown'}</Tag> },
          { title: 'Layout', width: 190, render: (_, reference) => <Tag>{referenceLayout(reference)}</Tag> },
          { title: 'Rating', width: 90, render: (_, reference) => reference.rating || 4 },
          { title: 'Roles', width: 220, render: (_, reference) => referenceRoleSummary(reference) },
          {
            title: 'Approved',
            width: 95,
            render: (_, reference) => <Switch checked={reference.approved !== false} onChange={checked => onUpdate(reference, { approved: checked })} />,
          },
          {
            title: '启用',
            width: 80,
            render: (_, reference) => <Switch checked={reference.enabled} onChange={checked => onToggle(reference, checked)} />,
          },
          {
            title: '',
            width: 64,
            render: (_, reference) => (
              <Popconfirm title="删除这条参考 MIDI？" onConfirm={() => onDelete(reference)} okText="删除" cancelText="取消">
                <Button danger size="small" icon={<Icon icon="mdi:trash-can-outline" />} />
              </Popconfirm>
            ),
          },
        ]}
        locale={{ emptyText: <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="还没有参考 MIDI" /> }}
      />

      <Drawer
        title={detail?.title || '参考 MIDI 详情'}
        open={!!detail}
        onClose={() => setDetail(null)}
        width={720}
      >
        {detail && (
          <div className="style-manager__reference-detail">
            <Space wrap>
              <Tag>{detail.key}</Tag>
              <Tag>{detail.bpm} BPM</Tag>
              <Tag>{detail.bars} bars</Tag>
              <Tag>{referenceNoteCount(detail)} notes</Tag>
              <Tag>{detail.loopType || 'unknown'}</Tag>
              <Tag>{referenceLayout(detail)}</Tag>
              <Tag>{referenceRoleSummary(detail)}</Tag>
            </Space>
            <FormGrid>
              <Field label="Loop Type">
                <Select
                  value={detail.loopType || 'unknown'}
                  onChange={value => onUpdate(detail, { loopType: value })}
                  options={[
                    { label: 'Hook Melody', value: 'hook_melody' },
                    { label: 'Arp Loop', value: 'arp_loop' },
                    { label: 'Chord Melody', value: 'chord_melody' },
                    { label: 'Unknown', value: 'unknown' },
                  ]}
                />
              </Field>
              <Field label="Layout">
                <Select
                  value={detail.layout || referenceLayout(detail)}
                  onChange={value => onUpdate(detail, { layout: value })}
                  options={[
                    { label: 'single_line', value: 'single_line' },
                    { label: 'arp_with_topline', value: 'arp_with_topline' },
                    { label: 'integrated_chord_melody', value: 'integrated_chord_melody' },
                  ]}
                />
              </Field>
              <Field label="Rating">
                <InputNumber value={detail.rating || 4} min={1} max={5} onChange={value => onUpdate(detail, { rating: Number(value || 4) })} />
              </Field>
              <Field label="Approved"><Switch checked={detail.approved !== false} onChange={checked => onUpdate(detail, { approved: checked })} /></Field>
              <Field label="Tags" full>
                <Select
                  mode="tags"
                  value={detail.tags || []}
                  onChange={tags => onUpdate(detail, { tags })}
                  options={[]}
                />
              </Field>
              <Field label="Notes" full>
                <Input.TextArea value={detail.notes || ''} onChange={event => onUpdate(detail, { notes: event.target.value })} rows={3} />
              </Field>
            </FormGrid>
            {detail.warnings.length > 0 && (
              <div className="style-manager__reference-warnings">
                {detail.warnings.map(warning => <Tag key={warning} color="orange">{warning}</Tag>)}
              </div>
            )}
            <h3>Pattern Card</h3>
            <pre>{detail.patternCard}</pre>
            <h3>Note DSL</h3>
            <pre>{detail.melodyDsl.slice(0, 120).join('\n')}</pre>
          </div>
        )}
      </Drawer>
    </div>
  );
}

function countSteps(steps: unknown): number {
  if (Array.isArray(steps)) return steps.length;
  if (typeof steps !== 'string' || !steps.trim()) return 0;
  try {
    const parsed = JSON.parse(steps);
    return Array.isArray(parsed) ? parsed.length : 0;
  } catch {
    return 0;
  }
}

function parseDrumSteps(steps: unknown): { pos: number; vel: number; prob?: number; ghost?: boolean; flam?: boolean }[] {
  if (Array.isArray(steps)) return steps as any[];
  if (typeof steps !== 'string' || !steps.trim()) return [];
  try {
    const parsed = JSON.parse(steps);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

async function loadDrumKitForStyle(machine: DrumMachine, styleId: string): Promise<boolean> {
  const samples: Record<string, string> = {};
  const addSample = (role: string, filePath?: string) => {
    if (!filePath) return;
    const normalized = role.toLowerCase().replace(/\s+/g, '');
    if (DRUM_SAMPLE_ROLES.includes(role)) samples[role] = filePath;
    if (normalized === '808' || normalized === '808sub' || normalized.includes('808sub') || normalized.includes('808bass')) {
      samples['808'] = filePath;
      samples['808 Sub'] = filePath;
      samples['808 Sub / Low End'] = filePath;
    }
  };

  try {
    const resp = await fetch(`/api/styles/${styleId}/instruments`);
    const data = await resp.json();
    for (const [role, info] of Object.entries(data.instruments || {}) as [string, any][]) {
      addSample(role, info?.filePath);
    }
  } catch {
    // fall back to defaults below
  }

  if (Object.keys(samples).length === 0) {
    try {
      const resp = await fetch('/api/one-shots/defaults');
      const data = await resp.json();
      for (const [role, info] of Object.entries(data.byRole || {}) as [string, any][]) {
        addSample(role, info?.filePath);
      }
    } catch {
      // handled by empty sample map below
    }
  }

  if (Object.keys(samples).length === 0) return false;
  await machine.loadKit(samples);
  return true;
}

function DrumSummaryTab({
  draft,
  drums,
  loading,
  onOpen,
}: {
  draft: StyleData;
  drums: DrumTemplateData[];
  loading: boolean;
  onOpen: () => void;
}) {
  const machineRef = useRef<DrumMachine | null>(null);
  const [previewing, setPreviewing] = useState(false);
  const [previewLoading, setPreviewLoading] = useState(false);
  const essentialRoles = ['kick', 'snare', 'hihat'];
  const configuredRoles = new Set(drums.map(drum => drum.instrument));
  const missingRoles = essentialRoles.filter(role => !configuredRoles.has(role));
  const totalSteps = drums.reduce((sum, drum) => sum + countSteps(drum.steps), 0);

  useEffect(() => () => {
    machineRef.current?.stop();
  }, []);

  useEffect(() => {
    machineRef.current?.stop();
    setPreviewing(false);
  }, [draft.id]);

  const handlePreview = async () => {
    if (previewing) {
      machineRef.current?.stop();
      setPreviewing(false);
      return;
    }
    if (drums.length === 0) {
      message.warning('该风格还没有可试听的鼓组模板');
      return;
    }

    setPreviewLoading(true);
    try {
      const machine = machineRef.current || new DrumMachine();
      machineRef.current = machine;
      machine.stop();
      machine.onStep(step => setPreviewing(step >= 0));
      const hasKit = await loadDrumKitForStyle(machine, draft.id);
      if (!hasKit) {
        message.warning('未找到可试听的鼓音色，请先在音色池或默认音色中配置鼓组音色');
        return;
      }
      machine.setBpm(draft.bpm_default || 120);
      machine.setTotalSteps(DRUM_PREVIEW_STEPS);
      machine.setLoop(false);
      setPreviewing(true);
      machine.playPattern(drums.map(drum => ({
        instrument: drum.instrument,
        steps: parseDrumSteps(drum.steps),
      })));
    } catch {
      message.error('试听失败');
    } finally {
      setPreviewLoading(false);
    }
  };

  const handleOpenEditor = () => {
    machineRef.current?.stop();
    setPreviewing(false);
    onOpen();
  };

  return (
    <div className="style-manager__drum-summary">
      <div className="style-manager__drum-summary-head">
        <div>
          <Text type="secondary">当前风格</Text>
          <h3>{draft.name}</h3>
        </div>
        <Space wrap>
          <Button
            icon={<Icon icon={previewing ? 'mdi:stop-circle-outline' : 'mdi:play-circle-outline'} />}
            loading={previewLoading}
            disabled={loading}
            onClick={handlePreview}
          >
            {previewing ? '停止试听' : '试听鼓组'}
          </Button>
          <Button type="primary" icon={<Icon icon="mdi:fullscreen" />} onClick={handleOpenEditor}>
            打开编排工作台
          </Button>
        </Space>
      </div>

      {/* <div className="style-manager__drum-stats">
        <div>
          <strong>{loading ? '-' : drums.length}</strong>
          <span>鼓轨道</span>
        </div>
        <div>
          <strong>{loading ? '-' : totalSteps}</strong>
          <span>触发点</span>
        </div>
        <div>
          <strong>{draft.bpm_default || '-'}</strong>
          <span>默认 BPM</span>
        </div>
      </div>

      {drums.length > 0 ? (
        <div className="style-manager__drum-roles">
          {drums.map(drum => (
            <Tag key={drum.id} color={drum.instrument === 'kick' ? 'blue' : drum.instrument === 'snare' ? 'red' : drum.instrument === 'hihat' ? 'cyan' : 'default'}>
              {drum.instrument} · MIDI {drum.midi_note} · {countSteps(drum.steps)} step
            </Tag>
          ))}
        </div>
      ) : (
        <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={loading ? '正在加载鼓组模板' : '该风格还没有鼓组模板'} />
      )}

      <div className="style-manager__drum-note">
        {missingRoles.length > 0
          ? `建议补齐核心鼓轨：${missingRoles.join(', ')}。`
          : '核心鼓轨已配置，进入工作台可以编辑 4 bar 网格、试听并保存。'}
      </div> */}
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
