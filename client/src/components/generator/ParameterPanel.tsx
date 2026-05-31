import { Select, Slider } from 'antd';
import './ParameterPanel.scss';

interface Props {
  keyRoot: string;
  mode: string;
  onKeyChange: (keyRoot: string, mode: string) => void;
  bpm: number;
  bars: number;
  onBpmChange: (b: number) => void;
  onBarsChange: (b: number) => void;
  recommendedKeys?: string[];
  bpmRange?: [number, number];
  loopType?: 'hook_melody' | 'arp_loop' | 'chord_melody' | 'mixed_batch';
  onLoopTypeChange?: (loopType: 'hook_melody' | 'arp_loop' | 'chord_melody' | 'mixed_batch') => void;
}

const KEY_ROOTS = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const MODES = ['major', 'minor'];

// Map old flat-key values to sharp
const FLAT_TO_SHARP: Record<string, string> = {
  'Db': 'C#', 'Eb': 'D#', 'Gb': 'F#', 'Ab': 'G#', 'Bb': 'A#',
};

function toSharp(key: string): string {
  return FLAT_TO_SHARP[key] || key;
}

// Parse "C# minor" → { keyRoot: "C#", mode: "minor" }
function parseKey(full: string): { keyRoot: string; mode: string } {
  const parts = full.split(/\s+/);
  let root = parts[0];
  let mode = parts[1] || 'minor';
  root = toSharp(root);
  if (!MODES.includes(mode)) mode = 'minor';
  return { keyRoot: root, mode };
}

export default function ParameterPanel({ keyRoot, mode, onKeyChange, bpm, bars, onBpmChange, onBarsChange, recommendedKeys, bpmRange, loopType, onLoopTypeChange }: Props) {
  const recParsed = (recommendedKeys || []).map(parseKey);

  const rootOptions = [
    ...(recParsed.length
      ? [{
          label: '推荐',
          options: [...new Set(recParsed.map(r => r.keyRoot))].map(k => ({ label: `★ ${k}`, value: k })),
        }]
      : []),
    ...KEY_ROOTS
      .filter(k => !recParsed.some(r => r.keyRoot === k))
      .map(k => ({ label: k, value: k })),
  ];

  const modeOptions = [
    ...(recParsed.length
      ? [{
          label: '推荐',
          options: [...new Set(recParsed.map(r => r.mode))].map(m => ({ label: `★ ${m === 'minor' ? 'Minor' : 'Major'}`, value: m })),
        }]
      : []),
    ...MODES
      .filter(m => !recParsed.some(r => r.mode === m))
      .map(m => ({ label: m === 'minor' ? 'Minor' : 'Major', value: m })),
  ];

  const recDisplay = recParsed.length
    ? `推荐: ${[...new Set(recParsed.map(r => `${r.keyRoot} ${r.mode}`))].slice(0, 3).join(', ')}`
    : '';

  return (
    <div className="parameter-panel">
      <div className="parameter-panel__title">参数设置</div>

      {loopType && onLoopTypeChange && (
        <div className="parameter-panel__field">
          <label className="parameter-panel__label">Loop Type</label>
          <Select
            value={loopType}
            onChange={onLoopTypeChange}
            className="parameter-panel__select"
            classNames={{ popup: { root: 'parameter-panel__select-dropdown' } }}
            options={[
              { label: 'Chord Melody - 和弦旋律', value: 'chord_melody' },
              { label: 'Mixed Batch - 混合灵感', value: 'mixed_batch' },
              { label: 'Arp Loop - 分解和弦', value: 'arp_loop' },
              { label: 'Hook Melody - 单线条旋律', value: 'hook_melody' },
            ]}
          />
          <div className="parameter-panel__hint">
            {loopType === 'chord_melody' && '和弦 + 顶部旋律一体的完整 loop 灵感。'}
            {loopType === 'mixed_batch' && '一次生成多种 loop 形态，没有明确方向时找灵感。'}
            {loopType === 'arp_loop' && '分解和弦、律动型 loop，作为 beat 主体灵感。'}
            {loopType === 'hook_melody' && '适合找主旋律 hook，自己加和弦、808 和鼓组。'}
          </div>
        </div>
      )}

      <div className="parameter-panel__field">
        <label className="parameter-panel__label">调式 {recDisplay}</label>
        <div style={{ display: 'flex', gap: 8 }}>
          <Select
            value={keyRoot}
            onChange={v => onKeyChange(v, mode)}
            options={rootOptions}
            className="parameter-panel__select"
            classNames={{ popup: { root: 'parameter-panel__select-dropdown' } }}
            style={{ flex: 1 }}
            placeholder="调号"
          />
          <Select
            value={mode}
            onChange={v => onKeyChange(keyRoot, v)}
            options={modeOptions}
            className="parameter-panel__select"
            classNames={{ popup: { root: 'parameter-panel__select-dropdown' } }}
            style={{ flex: 1 }}
            placeholder="大小调"
          />
        </div>
      </div>

      <div className="parameter-panel__field">
        <label className="parameter-panel__label">
          BPM: {bpm} {bpmRange ? `(推荐 ${bpmRange[0]}-${bpmRange[1]})` : ''}
        </label>
        <Slider
          min={40}
          max={200}
          value={bpm}
          onChange={v => onBpmChange(v)}
          className="parameter-panel__slider"
        />
        <div className="parameter-panel__range-labels">
          <span>40</span>
          <span>{bpmRange ? `${bpmRange[0]} - ${bpmRange[1]}` : '80 - 140'}</span>
          <span>200</span>
        </div>
      </div>

      <div className="parameter-panel__field">
        <label className="parameter-panel__label">小节数: {bars}</label>
        <Slider
          min={1}
          max={32}
          value={bars}
          onChange={v => onBarsChange(v)}
          className="parameter-panel__slider"
        />
        <div className="parameter-panel__range-labels">
          <span>1</span>
          <span>8 (推荐)</span>
          <span>32</span>
        </div>
      </div>
    </div>
  );
}
