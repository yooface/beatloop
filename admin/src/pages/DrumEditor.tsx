import React, { useEffect, useState, useRef, useCallback } from 'react';
import { Select, Button, Card, message, Space, Tag, Popover, Slider } from 'antd';
import { PlayCircleOutlined, PauseCircleOutlined, StopOutlined } from '@ant-design/icons';
import { fetchAllStyles, fetchDrums, updateDrum, type StyleData, type DrumTemplateData } from '../services/admin-api';
import { DrumMachine } from '../services/drum-machine';

// ─── Types ────────────────────────────────────────────────────────

interface DrumStep {
  pos: number; vel: number; prob?: number; ghost?: boolean; flam?: boolean;
}

interface KitData {
  id: number; name: string; description: string;
  samples: Record<string, string>;
}

const CELL_SIZE = 32;
const LABEL_WIDTH = 120;
const STEPS_PER_BAR = 16;
const TOTAL_BARS = 4;
const TOTAL_STEPS = STEPS_PER_BAR * TOTAL_BARS; // 64

// ─── Main Component ───────────────────────────────────────────────

export default function DrumEditor() {
  const [styles, setStyles] = useState<StyleData[]>([]);
  const [kits, setKits] = useState<KitData[]>([]);
  const [selectedStyle, setSelectedStyle] = useState<string>('');
  const [selectedKit, setSelectedKit] = useState<number>(0);
  const [drums, setDrums] = useState<DrumTemplateData[]>([]);
  const [loading, setLoading] = useState(false);
  const [playPos, setPlayPos] = useState(-1);
  const [playBpm, setPlayBpm] = useState(120);
  const [dirtySteps, setDirtySteps] = useState<Record<number, DrumStep[]>>({});

  const scrollRef = useRef<HTMLDivElement>(null);
  const drumRef = useRef<DrumMachine | null>(null);
  const allDrumsRef = useRef(drums);
  allDrumsRef.current = drums;
  const dirtyRef = useRef(dirtySteps);
  dirtyRef.current = dirtySteps;

  // Init
  useEffect(() => {
    fetchAllStyles().then(d => setStyles(d.styles)).catch(() => message.error('加载风格失败'));
    fetch('/api/admin/kits', { headers: { 'x-admin-key': localStorage.getItem('admin-key') || '' } })
      .then(r => r.json()).then(d => setKits(d.kits || [])).catch(() => {});
    drumRef.current = new DrumMachine();
    drumRef.current.onStep((step) => setPlayPos(step));
    return () => { drumRef.current?.stop(); };
  }, []);

  // Load drums for selected style
  const loadDrums = async (styleId: string) => {
    setSelectedStyle(styleId);
    setDirtySteps({});
    setLoading(true);
    try {
      const data = await fetchDrums(styleId);
      setDrums(data.drums);
    } catch { message.error('加载鼓组失败'); }
    setLoading(false);
  };

  // Load selected kit
  const loadKit = async (kitId: number) => {
    setSelectedKit(kitId);
    const kit = kits.find(k => k.id === kitId);
    if (kit && drumRef.current) {
      await drumRef.current.loadKit(kit.samples);
    }
  };

  // Toggle step: off → accent(100) → ghost(30) → off
  const toggleStep = (drumId: number, pos: number) => {
    const steps = getSteps(drumId);
    const existing = steps.find(s => s.pos === pos);

    let newSteps: DrumStep[];
    if (!existing || existing.vel === 0) {
      // Off → Accent
      const filtered = steps.filter(s => s.pos !== pos);
      newSteps = [...filtered, { pos, vel: 100, ghost: false }].sort((a, b) => a.pos - b.pos);
    } else if (!existing.ghost) {
      // Accent → Ghost
      newSteps = steps.map(s => s.pos === pos ? { ...s, vel: 30, ghost: true } : s);
    } else {
      // Ghost → Off
      newSteps = steps.filter(s => s.pos !== pos);
    }

    setDirtySteps(prev => ({ ...prev, [drumId]: newSteps }));
  };

  const getSteps = (drumId: number): DrumStep[] => {
    if (dirtySteps[drumId]) return dirtySteps[drumId];
    const drum = drums.find(d => d.id === drumId);
    if (!drum) return [];
    return typeof drum.steps === 'string' ? JSON.parse(drum.steps) : drum.steps;
  };

  // Save all dirty drums
  const handleSaveAll = async () => {
    for (const [drumIdStr, steps] of Object.entries(dirtyRef.current)) {
      const drumId = parseInt(drumIdStr);
      await updateDrum(selectedStyle, drumId, { steps: JSON.stringify(steps) });
    }
    setDirtySteps({});
    const data = await fetchDrums(selectedStyle);
    setDrums(data.drums);
    message.success('已保存');
  };

  // Play / Stop
  const handlePlay = () => {
    if (!drumRef.current) return;
    const dm = drumRef.current;
    const currentDrums = allDrumsRef.current;

    const pattern = currentDrums.map(d => ({
      instrument: d.instrument,
      steps: dirtyRef.current[d.id] || (typeof d.steps === 'string' ? JSON.parse(d.steps) : d.steps),
    }));

    dm.setBpm(playBpm);
    dm.setTotalSteps(TOTAL_STEPS);
    dm.stop();
    dm.playPattern(pattern);
  };

  const isPlaying = playPos >= 0;
  const hasDirty = Object.keys(dirtySteps).length > 0;

  return (
    <div>
      {/* Toolbar */}
      <Card size="small" styles={{ body: { padding: '12px 16px' } }} style={{ marginBottom: 12 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
          <Space>
            <span style={{ color: '#999', fontSize: 13 }}>风格:</span>
            <Select style={{ width: 180 }} placeholder="选择风格" value={selectedStyle || undefined}
              onChange={loadDrums}
              options={styles.map(s => ({ label: `${s.name} (${s.parent_style})`, value: s.id }))} />
          </Space>
          <Space>
            <span style={{ color: '#999', fontSize: 13 }}>鼓组:</span>
            <Select style={{ width: 160 }} placeholder="选择鼓组" value={selectedKit || undefined}
              onChange={loadKit}
              options={kits.map(k => ({ label: k.name, value: k.id }))} />
          </Space>
          <div style={{ flex: 1 }} />
          <Space>
            <span style={{ color: '#999', fontSize: 12 }}>BPM</span>
            <Slider style={{ width: 100, margin: 0 }} min={60} max={200} value={playBpm}
              onChange={v => setPlayBpm(v)} />
            <span style={{ color: '#aaa', fontSize: 12, width: 32 }}>{playBpm}</span>
          </Space>
          <Button icon={<PlayCircleOutlined />} type="primary" onClick={handlePlay}
            disabled={!selectedStyle || drums.length === 0 || isPlaying}>
            Play
          </Button>
          <Button icon={<StopOutlined />} onClick={() => drumRef.current?.stop()}
            disabled={!isPlaying}>
            Stop
          </Button>
          {hasDirty && (
            <Button type="primary" style={{ background: '#faad14', borderColor: '#faad14' }} onClick={handleSaveAll}>
              保存修改
            </Button>
          )}
        </div>
      </Card>

      {/* Drum Grid */}
      {drums.length > 0 ? (
        <Card size="small" styles={{ body: { padding: 0 } }}>
          {/* Bar ruler */}
          <div style={{ display: 'flex', marginLeft: LABEL_WIDTH, borderBottom: '1px solid #333' }}>
            {Array(TOTAL_BARS).fill(null).map((_, bar) => (
              <div key={bar} style={{
                width: STEPS_PER_BAR * CELL_SIZE, textAlign: 'center',
                borderRight: '2px solid #444', padding: '4px 0',
                fontSize: 11, color: '#888', background: '#1a1a1a',
              }}>
                Bar {bar + 1}
              </div>
            ))}
          </div>

          {/* Scrollable grid area */}
          <div
            ref={scrollRef}
            style={{ overflowX: 'auto', overflowY: 'auto', maxHeight: 'calc(100vh - 280px)' }}
          >
            {/* Column headers (beat markers) */}
            <div style={{ display: 'flex', marginLeft: LABEL_WIDTH, position: 'sticky', top: 0, zIndex: 2, background: '#141414' }}>
              {Array(TOTAL_STEPS).fill(null).map((_, i) => (
                <div key={i} style={{
                  width: CELL_SIZE, height: 20, display: 'flex', alignItems: 'center', justifyContent: 'center',
                  borderRight: i % 4 === 0 ? '1px solid #444' : '1px solid #2a2a2a',
                  fontSize: 9, color: i % 4 === 0 ? '#888' : '#555',
                  background: i % 16 === 0 ? '#1a1a1a' : 'transparent',
                }}>
                  {i % 4 === 0 ? `${Math.floor(i / 4) + 1}.${i % 4 + 1}` : ''}
                </div>
              ))}
            </div>

            {/* Instrument rows */}
            {drums.map(drum => {
              const steps = getSteps(drum.id);
              return (
                <DrumRow
                  key={drum.id}
                  drum={drum}
                  steps={steps}
                  onToggleStep={pos => toggleStep(drum.id, pos)}
                  onUpdateVel={(pos, vel) => {
                    const s = getSteps(drum.id);
                    const updated = s.map(st => st.pos === pos ? { ...st, vel: Math.max(1, Math.min(127, vel)) } : st);
                    setDirtySteps(prev => ({ ...prev, [drum.id]: updated }));
                  }}
                  playPos={playPos}
                />
              );
            })}
          </div>
        </Card>
      ) : (
        <div style={{ textAlign: 'center', padding: 60, color: '#666' }}>选择风格后编辑鼓组</div>
      )}
    </div>
  );
}

// ─── Drum Row Component ───────────────────────────────────────────

function DrumRow({ drum, steps, onToggleStep, onUpdateVel, playPos }: {
  drum: DrumTemplateData;
  steps: DrumStep[];
  onToggleStep: (pos: number) => void;
  onUpdateVel: (pos: number, vel: number) => void;
  playPos: number;
}) {
  const grid: (DrumStep | undefined)[] = Array(TOTAL_STEPS).fill(null);
  for (const s of steps) {
    if (s.pos < TOTAL_STEPS) grid[s.pos] = s;
  }

  return (
    <div style={{ display: 'flex', alignItems: 'center', borderBottom: '1px solid #2a2a2a' }}>
      {/* Label */}
      <div style={{
        width: LABEL_WIDTH, minWidth: LABEL_WIDTH, padding: '4px 8px',
        display: 'flex', alignItems: 'center', gap: 6,
        background: '#1a1a1a', position: 'sticky', left: 0, zIndex: 1,
        borderRight: '2px solid #333',
      }}>
        <Tag color={drum.instrument === 'kick' ? 'blue' : drum.instrument === 'snare' ? 'red' : drum.instrument === 'hihat' ? 'cyan' : 'purple'}
          style={{ margin: 0, fontSize: 10 }}>
          {drum.instrument}
        </Tag>
        <span style={{ fontSize: 10, color: '#666' }}>N{drum.midi_note}</span>
      </div>

      {/* Step cells */}
      <div style={{ display: 'flex' }}>
        {grid.map((step, i) => {
          const isAccent = step && step.vel > 0 && !step.ghost;
          const isGhost = step?.ghost;
          const isActive = step && step.vel > 0;
          const isBeatStart = i % 4 === 0;
          const isBarStart = i % 16 === 0;
          const isPlaying = i === playPos;

          let bg = 'transparent';
          if (isActive) {
            if (isAccent) {
              const alpha = 0.4 + (step.vel / 127) * 0.55;
              bg = `rgba(29,185,84,${alpha})`;
            } else if (isGhost) {
              bg = 'rgba(29,185,84,0.25)';
            }
          }

          return (
            <Popover key={i} content={
              isActive ? (
                <div style={{ width: 120 }}>
                  <div style={{ fontSize: 11, marginBottom: 4 }}>
                    Beat {Math.floor(i / 4) + 1}.{(i % 4) + 1} — {isGhost ? 'Ghost' : 'Accent'}
                  </div>
                  <Slider min={1} max={127} value={step.vel}
                    onChange={v => onUpdateVel(i, v)} />
                </div>
              ) : null
            } trigger="contextMenu">
              <div
                onClick={() => onToggleStep(i)}
                onContextMenu={e => { e.preventDefault(); if (!isActive) onToggleStep(i); }}
                title={`Beat ${Math.floor(i / 4) + 1}.${(i % 4) + 1}${isAccent ? ` vel:${step.vel}` : isGhost ? ' ghost' : ''}`}
                style={{
                  width: CELL_SIZE, height: CELL_SIZE,
                  background: bg,
                  borderRight: isBarStart ? '2px solid #444' : isBeatStart ? '1px solid #333' : '1px solid #2a2a2a',
                  cursor: 'pointer',
                  transition: 'background 0.08s',
                  position: 'relative',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                }}
              >
                {isActive && (
                  <div style={{
                    width: isAccent ? 10 : 6, height: isAccent ? 10 : 6,
                    borderRadius: '50%',
                    background: isAccent ? 'rgba(255,255,255,0.9)' : 'rgba(255,255,255,0.4)',
                    transition: 'all 0.08s',
                  }} />
                )}
                {isPlaying && (
                  <div style={{
                    position: 'absolute', bottom: 0, left: 0, right: 0, height: 2,
                    background: '#faad14',
                  }} />
                )}
              </div>
            </Popover>
          );
        })}
      </div>
    </div>
  );
}
