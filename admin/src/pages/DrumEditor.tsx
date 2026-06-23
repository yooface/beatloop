import React, { useEffect, useState, useRef } from 'react';
import { Select, Button, message, Space, Tag, Popover, Popconfirm, Slider, Modal } from 'antd';
import { PlayCircleOutlined, StopOutlined, PlusOutlined, DeleteOutlined } from '@ant-design/icons';
import { useSearchParams } from 'react-router-dom';
import { fetchAllStyles, fetchDrums, updateDrum, createDrum, deleteDrum, type StyleData, type DrumTemplateData } from '../services/admin-api';
import { DrumMachine } from '../services/drum-machine';
import { authStore } from '../stores';
import './DrumEditor.scss';

interface DrumStep { pos: number; vel: number; prob?: number; ghost?: boolean; flam?: boolean; }
const SPB = 16; // steps per bar
const BARS = 4;
const TOTAL = SPB * BARS;

interface DrumInstType { id: number; name: string; midi_note: number | null; }

// Derive drum role from instrument type name (e.g. "Kick" → "kick", "Hi-hat Closed" → "hihat")
function toDrumRole(name: string): string {
  const m: Record<string, string> = {
    'Kick': 'kick', 'Snare': 'snare', 'Clap': 'clap',
    'Hi-hat Closed': 'hihat', 'Hi-hat Open': 'oh',
    'Ride Cymbal': 'crash', 'Crash Cymbal': 'crash',
    'Rimshot': 'percussion', 'Cowbell': 'cowbell',
    'Tambourine': 'percussion', 'Shaker': 'percussion',
    'Tom Hi': 'tom', 'Tom Mid': 'tom', 'Tom Low': 'tom',
  };
  return m[name] || name.toLowerCase().replace(/\s+/g, '-');
}

const TAG_COLORS: Record<string, string> = {
  kick: '#1677ff', snare: '#f5222d', clap: '#fa8c16', hihat: '#13c2c2',
  oh: '#13c2c2', percussion: '#722ed1', cowbell: '#faad14', crash: '#eb2f96',
  fx: '#a0d911', tom: '#2f54eb',
};

interface DrumEditorProps {
  embeddedStyleId?: string;
  lockStyle?: boolean;
}

export default function DrumEditor({ embeddedStyleId, lockStyle = false }: DrumEditorProps) {
  const [searchParams, setSearchParams] = useSearchParams();
  const [styles, setStyles] = useState<StyleData[]>([]);
  const [styleId, setStyleId] = useState('');
  const [drums, setDrums] = useState<DrumTemplateData[]>([]);
  const [playPos, setPlayPos] = useState(-1);
  const [playBpm, setPlayBpm] = useState(120);
  const [loop, setLoop] = useState(false);
  const [dirty, setDirty] = useState<Record<number, DrumStep[]>>({});
  const [addOpen, setAddOpen] = useState(false);
  const [drumInstTypes, setDrumInstTypes] = useState<DrumInstType[]>([]);
  const [newInst, setNewInst] = useState<DrumInstType | null>(null);

  const dmRef = useRef<DrumMachine | null>(null);
  const drumsRef = useRef(drums); drumsRef.current = drums;
  const dirtyRef = useRef(dirty); dirtyRef.current = dirty;
  const selectedStyle = styles.find(style => style.id === styleId);

  const loadStyleInstruments = async (id: string) => {
    // Load style-configured instruments into the drum machine
    try {
      const resp = await fetch(`/api/styles/${id}/instruments`);
      const data = await resp.json();
      const instruments = data.instruments || {};
      const samples: Record<string, string> = {};
      for (const [role, info] of Object.entries(instruments) as [string, any][]) {
        // Only drum/rhythm roles
        if (['kick', 'snare', 'clap', 'hihat', 'oh', 'crash', 'percussion', 'cowbell', 'tom'].includes(role)) {
          samples[role] = info.filePath;
        }
      }
      if (Object.keys(samples).length > 0 && dmRef.current) {
        await dmRef.current.loadKit(samples);
      } else {
        // Fallback: load default one-shots for drum roles
        const defResp = await fetch('/api/one-shots/defaults');
        const defData = await defResp.json();
        const defSamples: Record<string, string> = {};
        for (const [role, info] of Object.entries(defData.byRole || {}) as [string, any][]) {
          if (['kick', 'snare', 'clap', 'hihat', 'oh', 'crash', 'percussion'].includes(role)) {
            defSamples[role] = info.filePath;
          }
        }
        if (Object.keys(defSamples).length > 0 && dmRef.current) {
          await dmRef.current.loadKit(defSamples);
        }
      }
    } catch { /* ignore */ }
  };

  useEffect(() => {
    const initialStyleId = embeddedStyleId || searchParams.get('style') || '';
    fetchAllStyles().then(d => {
      setStyles(d.styles);
      if (d.styles.length > 0) {
        const selected = d.styles.find(style => style.id === initialStyleId) || d.styles[0];
        setStyleId(selected.id);
        setPlayBpm(selected.bpm_default);
        fetchDrums(selected.id).then(d2 => setDrums(d2.drums)).catch(() => {});
        loadStyleInstruments(selected.id);
        if (!embeddedStyleId && initialStyleId !== selected.id) {
          setSearchParams({ style: selected.id }, { replace: true });
        }
      }
    }).catch(() => {});
    // Load drum instrument types from DB
    fetch('/api/instrument-types')
      .then(r => r.json())
      .then(d => setDrumInstTypes((d.types || []).filter((t: any) => t.category === 'drums' && t.midi_note != null)))
      .catch(() => {});
    dmRef.current = new DrumMachine();
    dmRef.current.onStep(s => setPlayPos(s));
    return () => { dmRef.current?.stop(); };
  }, []);

  const loadDrums = async (id: string) => {
    setStyleId(id); setDirty({});
    if (!embeddedStyleId) setSearchParams({ style: id });
    const s = styles.find(x => x.id === id);
    if (s) setPlayBpm(s.bpm_default);
    try { const d = await fetchDrums(id); setDrums(d.drums); } catch { message.error('加载失败'); }
    await loadStyleInstruments(id);
  };

  const getSteps = (drumId: number): DrumStep[] => {
    if (dirty[drumId]) return dirty[drumId];
    const d = drums.find(x => x.id === drumId);
    if (!d) return [];
    return typeof d.steps === 'string' ? JSON.parse(d.steps) : d.steps;
  };

  const toggle = (drumId: number, pos: number) => {
    const steps = getSteps(drumId);
    const ex = steps.find(s => s.pos === pos);
    let ns: DrumStep[];
    if (!ex || ex.vel === 0) {
      ns = [...steps.filter(s => s.pos !== pos), { pos, vel: 100, ghost: false }].sort((a, b) => a.pos - b.pos);
    } else if (!ex.ghost) {
      ns = steps.map(s => s.pos === pos ? { ...s, vel: 30, ghost: true } : s);
    } else {
      ns = steps.filter(s => s.pos !== pos);
    }
    setDirty(p => ({ ...p, [drumId]: ns }));
  };

  const saveAll = async () => {
    for (const [idStr, steps] of Object.entries(dirtyRef.current)) {
      await updateDrum(styleId, parseInt(idStr), { steps: JSON.stringify(steps) });
    }
    setDirty({});
    const data = await fetchDrums(styleId);
    setDrums(data.drums);
    message.success('已保存');
  };

  const handleAdd = async () => {
    if (!newInst || newInst.midi_note == null) return;
    const role = toDrumRole(newInst.name);
    try {
      const res = await createDrum(styleId, {
        instrument: role, midi_note: newInst.midi_note,
        grid_division: 16, swing: 0, humanize_amount: 0.05, steps: '[]', description: '',
      });
      setDrums(prev => [...prev, {
        id: res.id, style_id: styleId, instrument: role,
        midi_note: newInst.midi_note!, grid_division: 16, swing: 0,
        humanize_amount: 0.05, steps: '[]', description: '',
      }]);
      setAddOpen(false);
      message.success(`已添加 ${newInst.name}`);
    } catch { message.error('添加失败'); }
  };

  const handleDelete = async (drumId: number) => {
    try {
      await deleteDrum(styleId, drumId);
      setDrums(prev => prev.filter(d => d.id !== drumId));
      setDirty(prev => { const n = { ...prev }; delete n[drumId]; return n; });
      message.success('已删除');
    } catch { message.error('删除失败'); }
  };

  const handlePlay = () => {
    if (!dmRef.current) return;
    const dm = dmRef.current;
    dm.setBpm(playBpm); dm.setTotalSteps(TOTAL); dm.setLoop(loop); dm.stop();
    dm.playPattern(drumsRef.current.map(d => ({
      instrument: d.instrument,
      steps: dirtyRef.current[d.id] || (typeof d.steps === 'string' ? JSON.parse(d.steps) : d.steps),
    })));
  };

  const isPlaying = playPos >= 0;
  const hasDirty = Object.keys(dirty).length > 0;

  return (
    <div className="drum-editor">
      {/* ── Toolbar ── */}

        <div className="drum-editor__toolbar-row">
          {lockStyle ? (
            <Space>
              <span className="drum-editor__tool-label">风格:</span>
              <Tag color="green">{selectedStyle ? `${selectedStyle.name} (${selectedStyle.parent_style})` : styleId}</Tag>
            </Space>
          ) : (
            <Space><span className="drum-editor__tool-label">风格:</span>
              <Select style={{ width: 200 }} placeholder="选择风格" value={styleId || undefined} onChange={loadDrums}
                options={styles.map(s => ({ label: `${s.name} (${s.parent_style})`, value: s.id }))} />
            </Space>
          )}
          <span className="drum-editor__hint">音色自动从风格设置加载</span>
          <div style={{ flex: 1 }} />
          <Space><span className="drum-editor__tool-label">BPM</span>
            <Slider className="drum-editor__bpm-slider" min={60} max={200} value={playBpm} onChange={v => setPlayBpm(v)} />
            <span className="drum-editor__bpm-value">{playBpm}</span>
          </Space>
          <Button icon={<PlayCircleOutlined />} type="primary" onClick={handlePlay}
            disabled={!styleId || drums.length === 0 || isPlaying}>Play</Button>
          <Button icon={<StopOutlined />} onClick={() => dmRef.current?.stop()} disabled={!isPlaying}>Stop</Button>
          <Button type={loop ? 'primary' : 'default'}
            style={loop ? { background: '#722ed1', borderColor: '#722ed1' } : undefined}
            onClick={() => setLoop(!loop)} disabled={isPlaying}>
            循环 {loop ? 'ON' : 'OFF'}
          </Button>
          <Button icon={<PlusOutlined />} onClick={() => setAddOpen(true)} disabled={!styleId}>添加轨道</Button>
          {hasDirty && <Button type="primary" style={{ background: '#faad14', borderColor: '#faad14' }} onClick={saveAll}>保存修改</Button>}
        </div>

      {/* ── Grid ── */}
      {drums.length > 0 ? (
        <div className="drum-editor__grid-panel">
          <div className="drum-editor__scroll">
            <div className="drum-editor__grid">
              {/* Bar ruler */}
              <div className="drum-editor__bar-row">
                <div />
                {Array(BARS).fill(null).map((_, bar) => (
                  <div key={bar} className="drum-editor__bar-label" style={{
                    gridColumn: `${bar * SPB + 2} / ${(bar + 1) * SPB + 2}`,
                  }}>Bar {bar + 1}</div>
                ))}
              </div>

              {/* Beat header */}
              <div className="drum-editor__beat-row">
                <div />
                {Array(TOTAL).fill(null).map((_, i) => {
                  const bar = Math.floor(i / SPB);
                  const j = i % SPB;
                  const isBeat = i % 4 === 0;
                  return (
                    <div key={i}
                      className={`drum-editor__beat-cell ${isBeat ? 'drum-editor__beat-cell--beat' : 'drum-editor__beat-cell--off'}`}>
                      {isBeat ? `${bar + 1}.${j / 4 + 1}` : ''}
                    </div>
                  );
                })}
              </div>

              {/* Instrument rows */}
              {drums.map(drum => (
                <DrumRow key={drum.id} drum={drum}
                  steps={getSteps(drum.id)}
                  onToggle={pos => toggle(drum.id, pos)}
                  onVel={(pos, vel) => {
                    const s = getSteps(drum.id);
                    setDirty(p => ({ ...p, [drum.id]: s.map(st => st.pos === pos ? { ...st, vel: Math.max(1, Math.min(127, vel)) } : st) }));
                  }}
                  onDelete={() => handleDelete(drum.id)}
                  playPos={playPos} />
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div className="drum-editor__empty">
          {styleId ? '该风格尚无鼓组模板，点击上方「添加轨道」开始编辑' : '选择风格后编辑鼓组'}
        </div>
      )}

      {/* Add Modal */}
      <Modal title="添加鼓轨道" open={addOpen} onCancel={() => setAddOpen(false)} onOk={handleAdd} okText="添加" cancelText="取消" width={400}
        okButtonProps={{ disabled: !newInst || newInst.midi_note == null }}>
        <div className="drum-editor__modal-hint">选择鼓音色（来自乐器库）</div>
        <Select
          showSearch
          style={{ width: '100%' }}
          value={newInst?.id || undefined}
          onChange={(_val, opt) => {
            const o = opt as any;
            setNewInst({ id: o.value, name: o.label, midi_note: o.midiNote });
          }}
          placeholder="搜索并选择鼓音色"
          optionFilterProp="label"
          options={drumInstTypes.map(t => ({
            label: t.name,
            value: t.id,
            midiNote: t.midi_note,
          }))} />
        {newInst && <div className="drum-editor__modal-preview">将创建: {newInst.name}（MIDI {newInst.midi_note}，角色: {toDrumRole(newInst.name)}）</div>}
      </Modal>
    </div>
  );
}

// ─── DrumRow ─────────────────────────────────────────────────

function DrumRow({ drum, steps, onToggle, onVel, onDelete, playPos }: {
  drum: DrumTemplateData; steps: DrumStep[]; onToggle: (pos: number) => void;
  onVel: (pos: number, vel: number) => void; onDelete: () => void; playPos: number;
}) {
  const grid: (DrumStep | undefined)[] = Array(TOTAL).fill(null);
  for (const s of steps) { if (s.pos < TOTAL) grid[s.pos] = s; }

  return (
    <div className="drum-editor__row">
      {/* Label */}
      <div className="drum-editor__label">
        <Tag color={TAG_COLORS[drum.instrument] || 'default'} className="drum-editor__label-tag">{drum.instrument}</Tag>
        <span className="drum-editor__label-note">N{drum.midi_note}</span>
        <Popconfirm title="删除此轨道？" onConfirm={onDelete} okText="删除" cancelText="取消">
          <DeleteOutlined className="drum-editor__label-del" />
        </Popconfirm>
      </div>

      {/* Step cells */}
      {Array(TOTAL).fill(null).map((_, i) => {
        const bar = Math.floor(i / SPB);
        const j = i % SPB;
        const step = grid[i];
        const isAccent = step && step.vel > 0 && !step.ghost;
        const isGhost = step?.ghost;
        const isActive = step && step.vel > 0;
        const isBeat = i % 4 === 0;
        const isBarOdd = bar % 2 === 0;

        const cls = [
          'drum-editor__cell',
          isBeat ? 'drum-editor__cell--beat' : 'drum-editor__cell--off',
          isBarOdd ? 'drum-editor__cell--bar-odd' : 'drum-editor__cell--bar-even',
          isAccent ? 'drum-editor__cell--accent' : '',
          isGhost ? 'drum-editor__cell--ghost' : '',
          i === playPos ? 'drum-editor__cell--playing' : '',
        ].filter(Boolean).join(' ');

        return (
          <Popover key={i} content={isActive ? (
            <div style={{ width: 120 }}>
              <div style={{ fontSize: 11, marginBottom: 4 }}>Beat {bar + 1}.{j / 4 + 1} — {isGhost ? 'Ghost' : 'Accent'}</div>
              <Slider min={1} max={127} value={step.vel} onChange={v => onVel(i, v)} />
            </div>
          ) : null} trigger="contextMenu">
            <div className={cls}
              onClick={() => onToggle(i)}
              onContextMenu={e => { e.preventDefault(); if (!isActive) onToggle(i); }}
              title={`Beat ${bar + 1}.${j / 4 + 1}${isAccent ? ` vel:${step.vel}` : isGhost ? ' ghost' : ''}`}>
              {isActive && <div className={`drum-editor__dot ${isAccent ? 'drum-editor__dot--accent' : 'drum-editor__dot--ghost'}`} />}
            </div>
          </Popover>
        );
      })}
    </div>
  );
}
