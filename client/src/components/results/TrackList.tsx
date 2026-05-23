import { useState } from 'react';
import { Icon } from '@iconify/react';
import type { CompositionTrack, ChordEntry } from '../../types/composition';
import PianoRoll, { getTrackColor } from './PianoRoll';
import './TrackList.scss';

interface Props {
  tracks: CompositionTrack[];
  soloTracks: Set<string>;
  muteTracks: Set<string>;
  onSolo: (name: string) => void;
  onMute: (name: string) => void;
  chordProgression?: ChordEntry[];
  bars: number;
  bpm: number;
}

const TRACK_TYPE_LABELS: Record<string, string> = {
  chords: '和弦',
  melody: '主旋律',
  counterMelody: '副旋律',
  bass: '低频',
  pad: '铺底',
  fx: '音效',
  kick: '底鼓',
  snare: '军鼓',
  clap: '拍手',
  hihat: '踩镲',
  percussion: '打击乐',
  drumKit: '鼓组',
  riser: '上升音效',
  oneShot: '单发音色',
};

const ROLE_LABELS: Record<string, string> = {
  lead: '主角',
  chords: '和声',
  counter: '回应',
  bass: '低频',
  texture: '纹理',
  rhythm: '节奏',
  accent: '点缀',
  transition: '过渡',
};

const IMPORTANCE_LABELS: Record<string, string> = {
  primary: '核心',
  support: '支撑',
  texture: '氛围',
  optional: '可选',
};

const DENSITY_LABELS: Record<string, string> = {
  verySparse: '极疏',
  sparse: '稀疏',
  medium: '中等',
  dense: '密集',
};

function getInstrumentName(track: CompositionTrack): string {
  return track.instrument?.name || track.programName || track.name;
}

function getTrackSubtitle(track: CompositionTrack): string {
  const parts = [
    track.role ? (ROLE_LABELS[track.role] || track.role) : TRACK_TYPE_LABELS[track.type] || track.type,
    track.importance ? IMPORTANCE_LABELS[track.importance] || track.importance : null,
    track.density ? DENSITY_LABELS[track.density] || track.density : null,
    track.instrument?.family,
  ].filter(Boolean);
  return parts.join(' / ');
}

export default function TrackList({ tracks, soloTracks, muteTracks, onSolo, onMute, chordProgression, bars, bpm }: Props) {
  const [openRollTrack, setOpenRollTrack] = useState<string | null>(null);
  const [showOverview, setShowOverview] = useState(false);

  const toggleTrackRoll = (trackName: string) => {
    setOpenRollTrack(prev => prev === trackName ? null : trackName);
  };

  return (
    <div className="track-list">
      <div className="track-list__title">
        <span>乐器轨道</span>
        <button
          onClick={() => { setShowOverview(!showOverview); setOpenRollTrack(null); }}
          className={`track-list__midi-btn ${showOverview ? 'track-list__midi-btn--active' : ''}`}
          title="总览 MIDI"
        >
          <Icon icon="mdi:piano" /> MIDI 总览
        </button>
      </div>

      {chordProgression && chordProgression.length > 0 && (
        <div className="track-list__chords">
          <span className="track-list__chords-label">和声:</span>
          {chordProgression.map((c, i) => (
            <span key={i} className="track-list__chord-pill">{c.chord}</span>
          ))}
        </div>
      )}

      {showOverview && (
        <div className="track-list__all-roll">
          <PianoRoll tracks={tracks} bars={bars} bpm={bpm} />
        </div>
      )}

      <div className="track-list__items">
        {tracks.map(track => {
          const hasSolo = soloTracks.size > 0;
          const isSoloed = soloTracks.has(track.name);
          const isMuted = muteTracks.has(track.name);
          const isAudible = hasSolo ? isSoloed : !isMuted;
          const color = getTrackColor(track.type);
          const isRollOpen = openRollTrack === track.name;
          const instrumentName = getInstrumentName(track);
          const subtitle = getTrackSubtitle(track);

          return (
            <div key={track.name}>
              <div
                className={`track-list__track ${!isAudible ? 'track-list__track--muted' : ''} ${isSoloed ? 'track-list__track--soloed' : ''}`}
              >
                <div className="track-list__track-info">
                  <div className="track-list__track-name">
                    <span className="track-list__color-dot" style={{ background: color }} />
                    <span>{instrumentName}</span>
                    {track.name !== instrumentName && (
                      <span className="track-list__track-alias">{track.name}</span>
                    )}
                  </div>
                  <div className="track-list__track-meta">
                    {subtitle && <span>{subtitle}</span>}
                    {track.programName && track.programName !== instrumentName ? <span>{track.programName}</span> : null}
                    {track.midiChannel === 9 ? <span>Ch.10 鼓组</span> : <span>Ch.{track.midiChannel + 1}</span>}
                    <span className="track-list__note-count">{track.notes.length} 音符</span>
                  </div>
                  {track.behavior && (
                    <div className="track-list__track-behavior">{track.behavior}</div>
                  )}
                </div>
                <div className="track-list__actions">
                  <button
                    onClick={() => onSolo(track.name)}
                    className={`track-list__action ${isSoloed ? 'track-list__action--solo' : ''}`}
                    title="Solo"
                  >S</button>
                  <button
                    onClick={() => onMute(track.name)}
                    className={`track-list__action ${isMuted ? 'track-list__action--mute' : ''}`}
                    title="Mute"
                  >M</button>
                  <button
                    onClick={() => toggleTrackRoll(track.name)}
                    className={`track-list__action ${isRollOpen ? 'track-list__action--active' : ''}`}
                    title="MIDI 钢琴窗"
                  >
                    <Icon icon="mdi:piano" />
                  </button>
                </div>
              </div>
              {isRollOpen && (
                <PianoRoll tracks={tracks} bars={bars} bpm={bpm} filterTrack={track.name} />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
