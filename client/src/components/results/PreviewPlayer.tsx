import { Icon } from '@iconify/react';
import './PreviewPlayer.scss';

interface Props {
  isPlaying: boolean;
  currentBeat: number;
  totalBeats: number;
  bpm: number;
  loop: boolean;
  onPlay: () => void;
  onPause: () => void;
  onStop: () => void;
  onLoopToggle: () => void;
}

function formatTime(beat: number, bpm: number): string {
  if (beat < 0 || bpm <= 0) return '0:00';
  const totalSec = (beat / bpm) * 60;
  const min = Math.floor(totalSec / 60);
  const sec = Math.floor(totalSec % 60);
  return `${min}:${sec.toString().padStart(2, '0')}`;
}

export default function PreviewPlayer({ isPlaying, currentBeat, totalBeats, bpm, loop, onPlay, onPause, onStop, onLoopToggle }: Props) {
  const progress = Math.min((currentBeat / totalBeats) * 100, 100);
  const currentBar = Math.floor(currentBeat / 4) + 1;
  const beatInBar = Math.floor(currentBeat % 4) + 1;

  return (
    <div className="preview-player">
      <div className="preview-player__controls">
        <button
          className={`preview-player__btn ${loop ? 'preview-player__btn--active' : ''}`}
          onClick={onLoopToggle}
          title={loop ? '关闭循环' : '循环播放'}
        >
          <Icon icon="mdi:repeat" width={18} height={18} />
        </button>
        <button className="preview-player__btn" onClick={onStop} title="停止">
          <Icon icon="mdi:stop" width={18} height={18} />
        </button>
        {isPlaying ? (
          <button className="preview-player__btn" onClick={onPause} title="暂停">
            <Icon icon="mdi:pause" width={22} height={22} />
          </button>
        ) : (
          <button className="preview-player__btn" onClick={onPlay} title="播放">
            <Icon icon="mdi:play" width={22} height={22} />
          </button>
        )}
        <div className="preview-player__progress-wrap">
          <div className="preview-player__progress-bar">
            <div className="preview-player__progress-fill" style={{ width: `${progress}%` }} />
          </div>
        </div>
        <span className="preview-player__time">
          {formatTime(currentBeat, bpm)} / {formatTime(totalBeats, bpm)}
        </span>
      </div>
      <div className="preview-player__info">
        Bar {currentBar} / {Math.ceil(totalBeats / 4)} &middot; Beat {beatInBar} &middot; {bpm} BPM
      </div>
    </div>
  );
}
