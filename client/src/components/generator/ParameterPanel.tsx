import { Select, Slider } from 'antd';
import './ParameterPanel.scss';

interface Props {
  selectedKey: string;
  bpm: number;
  bars: number;
  onKeyChange: (k: string) => void;
  onBpmChange: (b: number) => void;
  onBarsChange: (b: number) => void;
  recommendedKeys?: string[];
  bpmRange?: [number, number];
}

const ALL_KEYS = [
  'C major', 'C minor',
  'C# minor', 'Db major',
  'D major', 'D minor',
  'Eb major', 'Eb minor',
  'E minor', 'E major',
  'F major', 'F minor',
  'F# minor', 'Gb major',
  'G major', 'G minor',
  'Ab major', 'Ab minor',
  'A major', 'A minor',
  'Bb major', 'Bb minor',
  'B minor', 'B major',
];

export default function ParameterPanel({ selectedKey, bpm, bars, onKeyChange, onBpmChange, onBarsChange, recommendedKeys, bpmRange }: Props) {
  const keyOptions = [
    ...(recommendedKeys?.length
      ? [{ label: '推荐调式', options: recommendedKeys.map(k => ({ label: `★ ${k}`, value: k })) }]
      : []),
    {
      label: '全部调式',
      options: ALL_KEYS
        .filter(k => !recommendedKeys?.includes(k))
        .map(k => ({ label: k, value: k })),
    },
  ];

  return (
    <div className="parameter-panel">
      <div className="parameter-panel__title">参数设置</div>

      <div className="parameter-panel__field">
        <label className="parameter-panel__label">
          调式 {recommendedKeys?.length ? `(推荐: ${recommendedKeys.slice(0, 3).join(', ')})` : ''}
        </label>
        <Select
          value={selectedKey}
          onChange={onKeyChange}
          options={keyOptions}
          className="parameter-panel__select"
          popupClassName="parameter-panel__select-dropdown"
        />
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
