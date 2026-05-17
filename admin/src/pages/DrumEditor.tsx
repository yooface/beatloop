import React, { useEffect, useState, useRef, useCallback } from 'react';
import { Select, Button, Card, message, Space, Tag, Popover, Slider, Modal, InputNumber, Input } from 'antd';
import { PlayCircleOutlined, StopOutlined, PlusOutlined, DeleteOutlined } from '@ant-design/icons';
import { fetchAllStyles, fetchDrums, updateDrum, createDrum, deleteDrum, type StyleData, type DrumTemplateData } from '../services/admin-api';
import { DrumMachine } from '../services/drum-machine';

interface DrumStep { pos: number; vel: number; prob?: number; ghost?: boolean; flam?: boolean; }
interface KitData { id: number; name: string; description: string; samples: Record<string, string>; }

const CELL = 32;
const LABEL = 120;
const SPB = 16;
const BARS = 4;
const TOTAL = SPB * BARS;

// GM Drum sound library for adding new tracks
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

const COLOR_MAP: Record<string, string> = {
  kick: '#1677ff', snare: '#f5222d', clap: '#fa8c16', hihat: '#13c2c2',
  oh: '#13c2c2', percussion: '#722ed1', cowbell: '#faad14', crash: '#eb2f96',
  fx: '#a0d911', tom: '#2f54eb',
};

export default function DrumEditor() {
  const [styles, setStyles] = useState<StyleData[]>([]);
  const [kits, setKits] = useState<KitData[]>([]);
  const [styleId, setStyleId] = useState('');
  const [kitId, setKitId] = useState(0);
  const [drums, setDrums] = useState<DrumTemplateData[]>([]);
  const [playPos, setPlayPos] = useState(-1);
  const [playBpm, setPlayBpm] = useState(120);
  const [dirty, setDirty] = useState<Record<number, DrumStep[]>>({});
  const [addOpen, setAddOpen] = useState(false);
  const [newInst, setNewInst] = useState(GM_DRUM_SOUNDS[0]);

  const scrollRef = useRef<HTMLDivElement>(null);
  const dmRef = useRef<DrumMachine | null>(null);
  const drumsRef = useRef(drums); drumsRef.current = drums;
  const dirtyRef = useRef(dirty); dirtyRef.current = dirty;

  useEffect(() => {
    fetchAllStyles().then(d => setStyles(d.styles)).catch(() => {});
    fetch('/api/admin/kits', { headers: { 'x-admin-key': localStorage.getItem('admin-key') || '' } })
      .then(r => r.json()).then(d => setKits(d.kits || [])).catch(() => {});
    dmRef.current = new DrumMachine();
    dmRef.current.onStep(s => setPlayPos(s));
    return () => { dmRef.current?.stop(); };
  }, []);

  const loadDrums = async (id: string) => {
    setStyleId(id); setDirty({});
    try { const d = await fetchDrums(id); setDrums(d.drums); } catch { message.error('加载失败'); }
  };
  const loadKit = async (id: number) => {
    setKitId(id);
    const kit = kits.find(k => k.id === id);
    if (kit && dmRef.current) await dmRef.current.loadKit(kit.samples);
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
      const id = parseInt(idStr);
      await updateDrum(styleId, id, { steps: JSON.stringify(steps) });
    }
    setDirty({});
    const data = await fetchDrums(styleId);
    setDrums(data.drums);
    message.success('已保存');
  };

  const handleAdd = async () => {
    try {
      const emptySteps: DrumStep[] = [];
      const res = await createDrum(styleId, {
        instrument: newInst.instrument,
        midi_note: newInst.midiNote,
        grid_division: 16,
        swing: 0,
        humanize_amount: 0.05,
        steps: JSON.stringify(emptySteps),
        description: '',
      });
      setDrums(prev => [...prev, {
        id: res.id, style_id: styleId,
        instrument: newInst.instrument,
        midi_note: newInst.midiNote,
        grid_division: 16, swing: 0, humanize_amount: 0.05,
        steps: '[]', description: '',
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
    dm.setBpm(playBpm);
    dm.setTotalSteps(TOTAL);
    dm.stop();
    const pattern = drumsRef.current.map(d => ({
      instrument: d.instrument,
      steps: dirtyRef.current[d.id] || (typeof d.steps === 'string' ? JSON.parse(d.steps) : d.steps),
    }));
    dm.playPattern(pattern);
  };

  const isPlaying = playPos >= 0;
  const hasDirty = Object.keys(dirty).length > 0;

  return (
    <div>
      <Card size="small" styles={{ body: { padding: '10px 16px' } }} style={{ marginBottom: 12 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
          <Space><span style={{ color: '#999', fontSize: 13 }}>风格:</span>
            <Select style={{ width: 180 }} placeholder="选择风格" value={styleId || undefined} onChange={loadDrums}
              options={styles.map(s => ({ label: `${s.name} (${s.parent_style})`, value: s.id }))} />
          </Space>
          <Space><span style={{ color: '#999', fontSize: 13 }}>鼓组:</span>
            <Select style={{ width: 150 }} placeholder="采样鼓组" value={kitId || undefined} onChange={loadKit}
              options={kits.map(k => ({ label: k.name, value: k.id }))} />
          </Space>
          <div style={{ flex: 1 }} />
          <Space><span style={{ color: '#999', fontSize: 12 }}>BPM</span>
            <Slider style={{ width: 90, margin: 0 }} min={60} max={200} value={playBpm} onChange={v => setPlayBpm(v)} />
            <span style={{ color: '#aaa', fontSize: 12, width: 28 }}>{playBpm}</span>
          </Space>
          <Button icon={<PlayCircleOutlined />} type="primary" onClick={handlePlay}
            disabled={!styleId || drums.length === 0 || isPlaying}>Play</Button>
          <Button icon={<StopOutlined />} onClick={() => dmRef.current?.stop()} disabled={!isPlaying}>Stop</Button>
          <Button icon={<PlusOutlined />} onClick={() => setAddOpen(true)} disabled={!styleId}>添加轨道</Button>
          {hasDirty && <Button type="primary" style={{ background: '#faad14', borderColor: '#faad14' }} onClick={saveAll}>保存修改</Button>}
        </div>
      </Card>

      {drums.length > 0 ? (
        <Card size="small" styles={{ body: { padding: 0 } }}>
          <div ref={scrollRef} style={{ overflowX: 'auto', overflowY: 'auto', maxHeight: 'calc(100vh - 270px)' }}>
            {/*
              Grid: label(120) [16 steps(32) * 2px sep] × 3 + 16 steps(32)
              = 120 + (16*32 + 2)*3 + 16*32 = 120 + 514*3 + 512
              Separator columns make bar boundaries PHYSICAL grid lines — impossible to misalign.
            */}
            <div style={{
              display: 'grid',
              gridTemplateColumns: `${LABEL}px ${Array(BARS).fill(null).map(() => `repeat(${SPB}, ${CELL}px)`).join(' 2px ')}`,
              width: 'max-content',
            }}>
              {/* Row 0: Bar ruler (sticky) */}
              <div style={{ gridColumn: '1 / -1', display: 'grid', gridTemplateColumns: 'subgrid',
                position: 'sticky', top: 0, zIndex: 3, height: 22 }}>
                <div style={{ background: '#141414' }} />
                {Array(BARS).fill(null).map((_, bar) => (
                  <React.Fragment key={bar}>
                    {/* 16 step cells for this bar */}
                    <div style={{
                      gridColumn: `${bar * (SPB + 1) + 2} / ${bar * (SPB + 1) + SPB + 2}`,
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      background: '#1a1a1a', fontSize: 11, color: '#888',
                    }}>Bar {bar + 1}</div>
                    {/* Separator column (except after last bar) */}
                    {bar < BARS - 1 && <div style={{ background: '#2a2a2a' }} />}
                  </React.Fragment>
                ))}
              </div>

              {/* Row 1: Beat header (sticky) */}
              <div style={{ gridColumn: '1 / -1', display: 'grid', gridTemplateColumns: 'subgrid',
                position: 'sticky', top: 22, zIndex: 2 }}>
                <div style={{ background: '#141414' }} />
                {Array(BARS).fill(null).map((_, bar) => (
                  <React.Fragment key={bar}>
                    {Array(SPB).fill(null).map((__, j) => {
                      const i = bar * SPB + j;
                      const isBeat = i % 4 === 0;
                      return (
                        <div key={j} style={{
                          height: 18, display: 'flex', alignItems: 'center', justifyContent: 'center',
                          borderRight: isBeat ? '1px solid #333' : '1px solid #2a2a2a',
                          fontSize: 9, color: isBeat ? '#888' : '#555',
                          background: bar % 2 === 0 ? 'transparent' : 'rgba(255,255,255,0.015)',
                        }}>{isBeat ? `${bar + 1}.${j / 4 + 1}` : ''}</div>
                      );
                    })}
                    {bar < BARS - 1 && <div style={{ background: '#2a2a2a' }} />}
                  </React.Fragment>
                ))}
              </div>

              {/* Instrument rows */}
              {drums.map(drum => (
                <DrumRow key={drum.id} drum={drum}
                  steps={getSteps(drum.id)}
                  onToggle={pos => toggle(drum.id, pos)}
                  onVel={(pos, vel) => {
                    const s = getSteps(drum.id);
                    const u = s.map(st => st.pos === pos ? { ...st, vel: Math.max(1, Math.min(127, vel)) } : st);
                    setDirty(p => ({ ...p, [drum.id]: u }));
                  }}
                  onDelete={() => handleDelete(drum.id)}
                  playPos={playPos} />
              ))}
            </div>
          </div>
        </Card>
      ) : (
        <div style={{ textAlign: 'center', padding: 60, color: '#666' }}>选择风格后编辑鼓组</div>
      )}

      {/* Add Track Modal */}
      <Modal title="添加鼓轨道" open={addOpen} onCancel={() => setAddOpen(false)} onOk={handleAdd}
        okText="添加" cancelText="取消" width={400}>
        <div style={{ marginBottom: 12, color: '#999', fontSize: 12 }}>选择 GM 鼓音色</div>
        <Select style={{ width: '100%' }} value={newInst.label}
          onChange={(_val, opt) => { const o = opt as any; setNewInst({ label: o.label, instrument: o.instrument, midiNote: o.midiNote, color: o.color }); }}
          options={GM_DRUM_SOUNDS.map(s => ({
            label: `${s.label} (MIDI ${s.midiNote}, type: ${s.instrument})`,
            value: s.label,
            instrument: s.instrument,
            midiNote: s.midiNote,
            color: s.color,
          }))} />
        <div style={{ marginTop: 8, fontSize: 11, color: '#666' }}>
          将创建: instrument={newInst.instrument}, midiNote={newInst.midiNote}
        </div>
      </Modal>
    </div>
  );
}

// ─── DrumRow ──────────────────────────────────────────────────────

function DrumRow({ drum, steps, onToggle, onVel, onDelete, playPos }: {
  drum: DrumTemplateData; steps: DrumStep[]; onToggle: (pos: number) => void;
  onVel: (pos: number, vel: number) => void; onDelete: () => void; playPos: number;
}) {
  const allSteps: (DrumStep | undefined)[] = Array(TOTAL).fill(null);
  for (const s of steps) { if (s.pos < TOTAL) allSteps[s.pos] = s; }
  const tagColor = COLOR_MAP[drum.instrument] || '#888';

  return (
    <div style={{ gridColumn: '1 / -1', display: 'grid', gridTemplateColumns: 'subgrid',
      borderBottom: '1px solid #2a2a2a', alignItems: 'center' }}>
      {/* Label */}
      <div style={{
        padding: '3px 8px', display: 'flex', alignItems: 'center', gap: 6,
        background: '#1a1a1a', position: 'sticky', left: 0, zIndex: 1,
        borderRight: '2px solid #333', height: CELL,
      }}>
        <Tag color={tagColor} style={{ margin: 0, fontSize: 10 }}>{drum.instrument}</Tag>
        <span style={{ fontSize: 10, color: '#666', flex: 1 }}>N{drum.midi_note}</span>
        <DeleteOutlined style={{ fontSize: 12, color: '#666', cursor: 'pointer' }} onClick={onDelete} />
      </div>

      {/* Step cells + separators per bar */}
      {Array(BARS).fill(null).map((_, bar) => (
        <React.Fragment key={bar}>
          {Array(SPB).fill(null).map((__, j) => {
            const i = bar * SPB + j;
            const step = allSteps[i];
            const isAccent = step && step.vel > 0 && !step.ghost;
            const isGhost = step?.ghost;
            const isActive = step && step.vel > 0;
            const isBeat = i % 4 === 0;

            let bg = 'transparent';
            if (isActive) {
              bg = isAccent
                ? `rgba(29,185,84,${0.4 + (step.vel / 127) * 0.55})`
                : 'rgba(29,185,84,0.25)';
            }

            return (
              <Popover key={j} content={isActive ? (
                <div style={{ width: 120 }}>
                  <div style={{ fontSize: 11, marginBottom: 4 }}>
                    Beat {bar + 1}.{j / 4 + 1} — {isGhost ? 'Ghost' : 'Accent'}
                  </div>
                  <Slider min={1} max={127} value={step.vel} onChange={v => onVel(i, v)} />
                </div>
              ) : null} trigger="contextMenu">
                <div
                  onClick={() => onToggle(i)}
                  onContextMenu={e => { e.preventDefault(); if (!isActive) onToggle(i); }}
                  title={`Beat ${bar + 1}.${j / 4 + 1}${isAccent ? ` vel:${step.vel}` : isGhost ? ' ghost' : ''}`}
                  style={{
                    height: CELL, background: bg,
                    borderRight: isBeat ? '1px solid #333' : '1px solid #2a2a2a',
                    cursor: 'pointer', transition: 'background 0.06s', position: 'relative',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                  }}>
                  {isActive && (
                    <div style={{
                      width: isAccent ? 10 : 6, height: isAccent ? 10 : 6,
                      borderRadius: '50%',
                      background: isAccent ? 'rgba(255,255,255,0.9)' : 'rgba(255,255,255,0.4)',
                    }} />
                  )}
                  {i === playPos && <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: 2, background: '#faad14' }} />}
                </div>
              </Popover>
            );
          })}
          {/* 2px separator column between bars (skip after last) */}
          {bar < BARS - 1 && <div style={{ background: '#2a2a2a' }} />}
        </React.Fragment>
      ))}
    </div>
  );
}
