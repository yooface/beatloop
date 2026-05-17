import { Icon } from '@iconify/react';

interface Props {
  isPlaying: boolean;
  currentBeat: number;
  totalBeats: number;
  bpm: number;
  onPlay: () => void;
  onPause: () => void;
  onStop: () => void;
}

function formatTime(beat: number, bpm: number): string {
  const totalSec = (beat / bpm) * 60;
  const min = Math.floor(totalSec / 60);
  const sec = Math.floor(totalSec % 60);
  return `${min}:${sec.toString().padStart(2, '0')}`;
}

export default function PreviewPlayer({ isPlaying, currentBeat, totalBeats, bpm, onPlay, onPause, onStop }: Props) {
  const progress = Math.min((currentBeat / totalBeats) * 100, 100);
  const currentBar = Math.floor(currentBeat / 4) + 1;
  const beatInBar = Math.floor(currentBeat % 4) + 1;

  return (
    <div style={{
      background: 'var(--bg-secondary)',
      borderRadius: 'var(--radius-lg)',
      padding: '16px 20px',
      border: '1px solid var(--border)',
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 }}>
        <button
          onClick={onStop}
          style={btnStyle}
          title="停止"
        ><Icon icon="mdi:stop" width={18} height={18} /></button>
        {isPlaying ? (
          <button onClick={onPause} style={btnStyle} title="暂停">
            <Icon icon="mdi:pause" width={22} height={22} />
          </button>
        ) : (
          <button onClick={onPlay} style={btnStyle} title="播放">
            <Icon icon="mdi:play" width={22} height={22} />
          </button>
        )}
        <div style={{ flex: 1 }}>
          <div style={{
            height: 6,
            background: 'var(--bg-tertiary)',
            borderRadius: 'var(--radius-full)',
            overflow: 'hidden',
          }}>
            <div style={{
              height: '100%',
              width: `${progress}%`,
              background: 'var(--accent-primary)',
              borderRadius: 'var(--radius-full)',
              transition: 'width 0.1s linear',
            }} />
          </div>
        </div>
        <span style={{ fontSize: '13px', color: 'var(--text-secondary)', minWidth: 80, textAlign: 'right' }}>
          {formatTime(currentBeat, bpm)} / {formatTime(totalBeats, bpm)}
        </span>
      </div>
      <div style={{ fontSize: '12px', color: 'var(--text-tertiary)' }}>
        Bar {currentBar} / {Math.ceil(totalBeats / 4)} &middot; Beat {beatInBar} &middot; {bpm} BPM
      </div>
    </div>
  );
}

const btnStyle: React.CSSProperties = {
  width: 40,
  height: 40,
  borderRadius: '50%',
  background: 'var(--bg-tertiary)',
  color: 'var(--text-primary)',
  border: '1px solid var(--border)',
  fontSize: '16px',
  cursor: 'pointer',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
};
