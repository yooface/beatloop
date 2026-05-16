interface Props {
  key: string;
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

const inputStyle: React.CSSProperties = {
  width: '100%',
  padding: '8px 12px',
  background: 'var(--bg-primary)',
  border: '1px solid var(--border)',
  borderRadius: 'var(--radius-md)',
  color: 'var(--text-primary)',
  fontSize: '13px',
};

const labelStyle: React.CSSProperties = {
  fontSize: '13px',
  color: 'var(--text-secondary)',
  display: 'block',
  marginBottom: 6,
};

export default function ParameterPanel({ key, bpm, bars, onKeyChange, onBpmChange, onBarsChange, recommendedKeys, bpmRange }: Props) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div style={{ fontSize: '13px', color: 'var(--text-secondary)', fontWeight: 600 }}>
        参数设置
      </div>

      {/* Key */}
      <div>
        <label style={labelStyle}>
          调式 {recommendedKeys?.length ? '(推荐: ' + recommendedKeys.slice(0, 3).join(', ') + ')' : ''}
        </label>
        <select
          value={key}
          onChange={e => onKeyChange(e.target.value)}
          style={inputStyle}
        >
          {recommendedKeys && recommendedKeys.length > 0 && (
            <optgroup label="推荐调式">
              {recommendedKeys.map(k => (
                <option key={k} value={k}>{k} ★</option>
              ))}
            </optgroup>
          )}
          <optgroup label="全部调式">
            {ALL_KEYS.filter(k => !recommendedKeys?.includes(k)).map(k => (
              <option key={k} value={k}>{k}</option>
            ))}
          </optgroup>
        </select>
      </div>

      {/* BPM */}
      <div>
        <label style={labelStyle}>
          BPM: {bpm} {bpmRange ? `(推荐 ${bpmRange[0]}-${bpmRange[1]})` : ''}
        </label>
        <input
          type="range"
          min={40}
          max={200}
          value={bpm}
          onChange={e => onBpmChange(parseInt(e.target.value))}
          style={{ width: '100%', accentColor: 'var(--accent-primary)' }}
        />
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: 'var(--text-tertiary)' }}>
          <span>40</span>
          <span>{bpmRange ? `${bpmRange[0]} - ${bpmRange[1]}` : '80 - 140'}</span>
          <span>200</span>
        </div>
      </div>

      {/* Bars */}
      <div>
        <label style={labelStyle}>小节数: {bars}</label>
        <input
          type="range"
          min={1}
          max={32}
          value={bars}
          onChange={e => onBarsChange(parseInt(e.target.value))}
          style={{ width: '100%', accentColor: 'var(--accent-primary)' }}
        />
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: 'var(--text-tertiary)' }}>
          <span>1</span>
          <span>8 (推荐)</span>
          <span>32</span>
        </div>
      </div>
    </div>
  );
}
