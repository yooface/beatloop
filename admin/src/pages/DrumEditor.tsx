import React, { useEffect, useState, useRef } from 'react';
import { Select, Button, Card, message, Space, Tag, Popover, Popconfirm, Slider, Modal } from 'antd';
import { PlayCircleOutlined, StopOutlined, PlusOutlined, DeleteOutlined } from '@ant-design/icons';
import { fetchAllStyles, fetchDrums, updateDrum, createDrum, deleteDrum, type StyleData, type DrumTemplateData } from '../services/admin-api';
import { DrumMachine } from '../services/drum-machine';
import { authStore } from '../stores';
import './DrumEditor.scss';

interface DrumStep { pos: number; vel: number; prob?: number; ghost?: boolean; flam?: boolean; }
const SPB = 16; // steps per bar
const BARS = 4;
const TOTAL = SPB * BARS;

const GM_DRUM_SOUNDS: { label: string; instrument: string; midiNote: number; color: string }[] = [
  { label: 'Kick 808', instrument: 'kick', midiNote: 36, color: '#1677ff' },
  { label: 'Snare', instrument: 'snare', midiNote: 38, color: '#f5222d' },
  { label: 'Snare (Electric)', instrument: 'snare', midiNote: 40, color: '#f5222d' },
  { label: 'Clap', instrument: 'clap', midiNote: 39, color: '#fa8c16' },
  { label: 'Rimshot', instrument: 'percussion', midiNote: 37, color: '#722ed1' },
  { label: 'HH Closed', instrument: 'hihat', midiNote: 42, color: '#13c2c2' },
  { label: 'HH Open', instrument: 'oh', midiNote: 46, color: '#13c2c2' },
  { label: 'HH Pedal', instrument: 'hihat', midiNote: 44, color: '#13c2c2' },
  { label: 'Ride Cymbal', instrument: 'crash', midiNote: 51, color: '#13c2c2' },
  { label: 'Crash Cymbal', instrument: 'crash', midiNote: 49, color: '#eb2f96' },
  { label: 'Cowbell', instrument: 'cowbell', midiNote: 56, color: '#faad14' },
  { label: 'Tambourine', instrument: 'percussion', midiNote: 54, color: '#722ed1' },
  { label: 'Shaker', instrument: 'percussion', midiNote: 70, color: '#722ed1' },
  { label: 'Triangle (Mute)', instrument: 'fx', midiNote: 80, color: '#a0d911' },
  { label: 'Triangle (Open)', instrument: 'fx', midiNote: 81, color: '#a0d911' },
  { label: 'Hi Tom', instrument: 'tom', midiNote: 50, color: '#2f54eb' },
  { label: 'Mid Tom', instrument: 'tom', midiNote: 47, color: '#2f54eb' },
  { label: 'Low Tom', instrument: 'tom', midiNote: 45, color: '#2f54eb' },
  { label: 'High Bongo', instrument: 'percussion', midiNote: 60, color: '#722ed1' },
  { label: 'Low Bongo', instrument: 'percussion', midiNote: 61, color: '#722ed1' },
];

const TAG_COLORS: Record<string, string> = {
  kick: '#1677ff', snare: '#f5222d', clap: '#fa8c16', hihat: '#13c2c2',
  oh: '#13c2c2', percussion: '#722ed1', cowbell: '#faad14', crash: '#eb2f96',
  fx: '#a0d911', tom: '#2f54eb',
};

export default function DrumEditor() {
  const [styles, setStyles] = useState<StyleData[]>([]);
  const [styleId, setStyleId] = useState('');
  const [drums, setDrums] = useState<DrumTemplateData[]>([]);
  const [playPos, setPlayPos] = useState(-1);
  const [playBpm, setPlayBpm] = useState(120);
  const [loop, setLoop] = useState(false);
  const [dirty, setDirty] = useState<Record<number, DrumStep[]>>({});
  const [addOpen, setAddOpen] = useState(false);
  const [newInst, setNewInst] = useState(GM_DRUM_SOUNDS[0]);

  const dmRef = useRef<DrumMachine | null>(null);
  const drumsRef = useRef(drums); drumsRef.current = drums;
  const dirtyRef = useRef(dirty); dirtyRef.current = dirty;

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
    fetchAllStyles().then(d => {
      setStyles(d.styles);
      if (d.styles.length > 0) {
        const first = d.styles[0];
        setStyleId(first.id);
        setPlayBpm(first.bpm_default);
        fetchDrums(first.id).then(d2 => setDrums(d2.drums)).catch(() => {});
        loadStyleInstruments(first.id);
      }
    }).catch(() => {});
    dmRef.current = new DrumMachine();
    dmRef.current.onStep(s => setPlayPos(s));
    return () => { dmRef.current?.stop(); };
  }, []);

  const loadDrums = async (id: string) => {
    setStyleId(id); setDirty({});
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
    try {
      const res = await createDrum(styleId, {
        instrument: newInst.instrument, midi_note: newInst.midiNote,
        grid_division: 16, swing: 0, humanize_amount: 0.05, steps: '[]', description: '',
      });
      setDrums(prev => [...prev, {
        id: res.id, style_id: styleId, instrument: newInst.instrument,
        midi_note: newInst.midiNote, grid_division: 16, swing: 0,
        humanize_amount: 0.05, steps: '[]', description: '',
      }]);
      setAddOpen(false);
      message.success(`已添加 ${newInst.label}`);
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
      <Card size="small" className="drum-editor__toolbar">
        <div className="drum-editor__toolbar-row">
          <Space><span className="drum-editor__tool-label">风格:</span>
            <Select style={{ width: 200 }} placeholder="选择风格" value={styleId || undefined} onChange={loadDrums}
              options={styles.map(s => ({ label: `${s.name} (${s.parent_style})`, value: s.id }))} />
          </Space>
          <span className="drum-editor__tool-label" style={{ color: '#666', fontSize: 12 }}>音色自动从风格设置加载</span>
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
      </Card>

      {/* ── Grid ── */}
      {drums.length > 0 ? (
        <Card size="small" styles={{ body: { padding: 0 } }}>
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
        </Card>
      ) : (
        <div className="drum-editor__empty">
          {styleId ? '该风格尚无鼓组模板，点击上方「添加轨道」开始编辑' : '选择风格后编辑鼓组'}
        </div>
      )}

      {/* Add Modal */}
      <Modal title="添加鼓轨道" open={addOpen} onCancel={() => setAddOpen(false)} onOk={handleAdd} okText="添加" cancelText="取消" width={400}>
        <div style={{ marginBottom: 12, color: '#999', fontSize: 12 }}>选择 GM 鼓音色</div>
        <Select style={{ width: '100%' }} value={newInst.label}
          onChange={(_val, opt) => {
            const o = opt as any;
            setNewInst({ label: o.label, instrument: o.instrument, midiNote: o.midiNote, color: o.color });
          }}
          options={GM_DRUM_SOUNDS.map(s => ({
            label: `${s.label} (MIDI ${s.midiNote}, type: ${s.instrument})`,
            value: s.label, instrument: s.instrument, midiNote: s.midiNote, color: s.color,
          }))} />
        <div style={{ marginTop: 8, fontSize: 11, color: '#666' }}>将创建: {newInst.label}</div>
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
        <Tag color={TAG_COLORS[drum.instrument] || '#888'} className="drum-editor__label-tag">{drum.instrument}</Tag>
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
