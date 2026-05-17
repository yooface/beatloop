import React, { useEffect, useState } from 'react';
import { Select, Card, Button, InputNumber, Slider, Modal, Input, message, Space, Tag, Row, Col } from 'antd';
import { fetchAllStyles, fetchDrums, updateDrum, type StyleData, type DrumTemplateData } from '../services/admin-api';

interface DrumStep {
  pos: number; vel: number; prob?: number; ghost?: boolean; flam?: boolean;
}

const STYLE_NAMES: Record<string, string> = {
  boom: 'Boom Bap', trap: 'Trap',
};

export default function DrumEditor() {
  const [styles, setStyles] = useState<StyleData[]>([]);
  const [selectedStyle, setSelectedStyle] = useState<string>('');
  const [drums, setDrums] = useState<DrumTemplateData[]>([]);
  const [loading, setLoading] = useState(false);
  const [editing, setEditing] = useState<DrumTemplateData | null>(null);

  useEffect(() => {
    fetchAllStyles().then(d => setStyles(d.styles)).catch(() => message.error('加载风格失败'));
  }, []);

  const loadDrums = async (styleId: string) => {
    setSelectedStyle(styleId);
    setLoading(true);
    try {
      const data = await fetchDrums(styleId);
      setDrums(data.drums);
    } catch { message.error('加载鼓组失败'); }
    setLoading(false);
  };

  const handleSaveDrum = async (values: Partial<DrumTemplateData>) => {
    if (!editing) return;
    try {
      await updateDrum(editing.style_id, editing.id, values);
      setDrums(prev => prev.map(d => d.id === editing.id ? { ...d, ...values } : d));
      message.success('已保存');
      setEditing(null);
    } catch { message.error('保存失败'); }
  };

  return (
    <div>
      <Card size="small" style={{ marginBottom: 16 }}>
        <Space>
          <span style={{ color: '#999' }}>选择风格:</span>
          <Select
            style={{ width: 200 }}
            placeholder="选择风格"
            value={selectedStyle || undefined}
            onChange={loadDrums}
            options={styles.map(s => ({ label: `${s.name} (${s.parent_style})`, value: s.id }))}
          />
        </Space>
      </Card>

      <Row gutter={[16, 16]}>
        {drums.map(drum => {
          const steps: DrumStep[] = typeof drum.steps === 'string' ? JSON.parse(drum.steps) : drum.steps;
          const grid = Array(16).fill(null).map((_, i) => steps.find(s => s.pos === i));
          return (
            <Col key={drum.id} xs={24} sm={12} lg={8}>
              <Card
                title={
                  <Space>
                    <Tag color="green">{drum.instrument}</Tag>
                    <span>MIDI {drum.midi_note}</span>
                  </Space>
                }
                size="small"
                extra={
                  <Button size="small" onClick={() => setEditing(drum)}>编辑</Button>
                }
              >
                <DrumGridDisplay grid={grid} />
                <div style={{ marginTop: 8, fontSize: 11, color: '#999' }}>
                  Swing: {Math.round(drum.swing * 100)}% | Humanize: {Math.round(drum.humanize_amount * 100)}%
                </div>
              </Card>
            </Col>
          );
        })}
      </Row>

      {editing && (
        <DrumEditModal
          drum={editing}
          onSave={handleSaveDrum}
          onClose={() => setEditing(null)}
        />
      )}
    </div>
  );
}

function DrumGridDisplay({ grid }: { grid: (DrumStep | undefined)[] }) {
  return (
    <div style={{ display: 'flex', gap: 2 }}>
      {grid.map((step, i) => {
        const hasNote = step && step.vel > 0;
        const isGhost = step?.ghost;
        const intensity = hasNote ? step.vel / 127 : 0;
        const bg = hasNote
          ? isGhost ? `rgba(29,185,84,${0.3 + intensity * 0.3})` : `rgba(29,185,84,${0.4 + intensity * 0.6})`
          : 'rgba(255,255,255,0.04)';
        return (
          <div key={i} style={{
            width: '6.25%', height: 32, background: bg,
            borderRadius: 2, border: `1px solid ${i % 4 === 0 ? 'rgba(255,255,255,0.12)' : 'rgba(255,255,255,0.04)'}`,
            transition: 'background 0.1s',
          }} />
        );
      })}
    </div>
  );
}

function DrumEditModal({ drum, onSave, onClose }: {
  drum: DrumTemplateData;
  onSave: (v: Partial<DrumTemplateData>) => Promise<void>;
  onClose: () => void;
}) {
  const steps: DrumStep[] = typeof drum.steps === 'string' ? JSON.parse(drum.steps) : drum.steps;
  const [stepData, setStepData] = useState<DrumStep[]>(steps);
  const [swing, setSwing] = useState(drum.swing);
  const [humanize, setHumanize] = useState(drum.humanize_amount);
  const [desc, setDesc] = useState(drum.description);
  const [saving, setSaving] = useState(false);

  const toggleStep = (pos: number) => {
    setStepData(prev => {
      const existing = prev.find(s => s.pos === pos);
      if (existing && existing.vel > 0 && !existing.ghost) {
        // Make it a ghost note
        return prev.map(s => s.pos === pos ? { ...s, vel: 30, ghost: true } : s);
      } else if (existing && existing.ghost) {
        // Remove
        return prev.filter(s => s.pos !== pos);
      } else {
        // Add as regular hit
        const filtered = prev.filter(s => s.pos !== pos);
        return [...filtered, { pos, vel: 100, ghost: false }].sort((a, b) => a.pos - b.pos);
      }
    });
  };

  const setVel = (pos: number, vel: number) => {
    setStepData(prev => prev.map(s => s.pos === pos ? { ...s, vel: Math.max(1, Math.min(127, vel)) } : s));
  };

  const handleSave = async () => {
    setSaving(true);
    await onSave({
      steps: JSON.stringify(stepData),
      swing,
      humanize_amount: humanize,
      description: desc,
    });
    setSaving(false);
  };

  return (
    <Modal
      title={`编辑鼓组: ${drum.style_id} - ${drum.instrument} (MIDI ${drum.midi_note})`}
      open
      onCancel={onClose}
      onOk={handleSave}
      confirmLoading={saving}
      width={700}
    >
      <Space direction="vertical" style={{ width: '100%' }} size="middle">
        <div>
          <div style={{ marginBottom: 8, color: '#999', fontSize: 12 }}>
            Step 网格 (点击切换: 重击 → Ghost → 静音)
          </div>
          <div style={{ display: 'flex', gap: 3 }}>
            {Array(16).fill(null).map((_, i) => {
              const step = stepData.find(s => s.pos === i);
              const hasHit = step && step.vel > 0 && !step.ghost;
              const isGhost = step?.ghost;
              const bg = hasHit ? '#1DB954' : isGhost ? 'rgba(29,185,84,0.35)' : 'rgba(255,255,255,0.06)';
              return (
                <button
                  key={i}
                  onClick={() => toggleStep(i)}
                  style={{
                    width: '6.25%', height: 52, background: bg,
                    border: `1px solid ${i % 4 === 0 ? 'rgba(255,255,255,0.2)' : 'rgba(255,255,255,0.06)'}`,
                    borderRadius: 3, cursor: 'pointer',
                    display: 'flex', alignItems: 'flex-end', justifyContent: 'center',
                    paddingBottom: 2, fontSize: 10, color: '#fff',
                    position: 'relative',
                  }}
                >
                  {(hasHit || isGhost) ? (
                    <div style={{
                      position: 'absolute', top: 2, fontSize: 9,
                      color: hasHit ? '#fff' : 'rgba(255,255,255,0.5)',
                    }}>
                      {hasHit ? '●' : '○'}
                    </div>
                  ) : null}
                </button>
              );
            })}
          </div>
          {/* Step labels */}
          <div style={{ display: 'flex', marginTop: 4, fontSize: 10, color: '#666' }}>
            {Array(4).fill(null).map((_, i) => (
              <div key={i} style={{ width: '25%', textAlign: 'center' }}>Beat {i + 1}</div>
            ))}
          </div>
        </div>

        {/* Velocity editor for active steps */}
        {stepData.filter(s => s.vel > 0).length > 0 && (
          <div>
            <div style={{ marginBottom: 8, color: '#999', fontSize: 12 }}>力度调节</div>
            {stepData.filter(s => s.vel > 0).map(s => (
              <div key={s.pos} style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                <Tag style={{ width: 50, textAlign: 'center' }}>{s.pos / 4 + 1}.{(s.pos % 4) + 1}</Tag>
                <Slider
                  style={{ flex: 1 }} min={1} max={127}
                  value={s.vel}
                  onChange={v => setVel(s.pos, v)}
                />
                <span style={{ width: 30, fontSize: 12, color: '#999' }}>{s.vel}</span>
              </div>
            ))}
          </div>
        )}

        <Row gutter={16}>
          <Col span={8}>
            <div style={{ color: '#999', fontSize: 12, marginBottom: 4 }}>Swing</div>
            <Slider min={0} max={0.5} step={0.01} value={swing} onChange={setSwing} />
            <span style={{ fontSize: 11, color: '#666' }}>{Math.round(swing * 100)}%</span>
          </Col>
          <Col span={8}>
            <div style={{ color: '#999', fontSize: 12, marginBottom: 4 }}>Humanize</div>
            <Slider min={0} max={0.2} step={0.01} value={humanize} onChange={setHumanize} />
            <span style={{ fontSize: 11, color: '#666' }}>{Math.round(humanize * 100)}%</span>
          </Col>
          <Col span={8}>
            <div style={{ color: '#999', fontSize: 12, marginBottom: 4 }}>MIDI Note</div>
            <InputNumber value={drum.midi_note} disabled style={{ width: '100%' }} />
          </Col>
        </Row>

        <div>
          <div style={{ color: '#999', fontSize: 12, marginBottom: 4 }}>描述</div>
          <Input.TextArea value={desc} onChange={e => setDesc(e.target.value)} rows={2} />
        </div>
      </Space>
    </Modal>
  );
}
