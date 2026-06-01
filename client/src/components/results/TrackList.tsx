import { useState } from 'react';
import { Icon } from '@iconify/react';
import type { CompositionTrack, ChordEntry, PerTrackGuide } from '../../types/composition';
import PianoRoll, { getTrackColor } from './PianoRoll';
import './TrackList.scss';

interface Props {
  tracks: CompositionTrack[];
  soloTracks: Set<string>;
  muteTracks: Set<string>;
  onSolo: (name: string) => void;
  onMute: (name: string) => void;
  chordProgression?: ChordEntry[];
  perTrackGuide?: PerTrackGuide[];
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
  808: '808',
  snare: '军鼓',
  clap: '拍手',
  hihat: '踩镲',
  percussion: '打击乐',
  drumKit: '鼓组',
  oh: '开镲',
  crash: 'Crash',
  cowbell: '牛铃',
  tom: 'Tom',
  ride: 'Ride',
  rimshot: 'Rimshot',
  tambourine: '铃鼓',
  shaker: 'Shaker',
  perc: 'Perc',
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

function findGuide(track: CompositionTrack, guides: PerTrackGuide[] = []) {
  const instrumentName = getInstrumentName(track).toLowerCase();
  return guides.find(guide => guide.trackName === track.name)
    || guides.find(guide => guide.midiChannel === track.midiChannel)
    || guides.find(guide => guide.instrument?.toLowerCase() === instrumentName)
    || guides.find(guide => guide.trackName?.toLowerCase().includes(instrumentName));
}

export default function TrackList({
  tracks,
  soloTracks,
  muteTracks,
  onSolo,
  onMute,
  chordProgression,
  perTrackGuide = [],
  bars,
  bpm,
}: Props) {
  const [openRollTrack, setOpenRollTrack] = useState<string | null>(null);
  const [showOverview, setShowOverview] = useState(false);
  const [selectedTrackName, setSelectedTrackName] = useState<string | null>(() => tracks[0]?.name || null);

  const selectedTrack = tracks.find(track => track.name === selectedTrackName) || tracks[0] || null;
  const selectedGuide = selectedTrack ? findGuide(selectedTrack, perTrackGuide) : null;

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
          {chordProgression.map((chord, index) => (
            <span key={index} className="track-list__chord-pill">{chord.chord}</span>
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
          const isSelected = selectedTrack?.name === track.name;
          const instrumentName = getInstrumentName(track);
          const subtitle = getTrackSubtitle(track);

          return (
            <div key={track.name}>
              <div
                className={`track-list__track ${!isAudible ? 'track-list__track--muted' : ''} ${isSoloed ? 'track-list__track--soloed' : ''} ${isSelected ? 'track-list__track--selected' : ''}`}
                onClick={() => setSelectedTrackName(track.name)}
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
                    onClick={(event) => { event.stopPropagation(); onSolo(track.name); }}
                    className={`track-list__action ${isSoloed ? 'track-list__action--solo' : ''}`}
                    title="Solo"
                  >S</button>
                  <button
                    onClick={(event) => { event.stopPropagation(); onMute(track.name); }}
                    className={`track-list__action ${isMuted ? 'track-list__action--mute' : ''}`}
                    title="Mute"
                  >M</button>
                  <button
                    onClick={(event) => { event.stopPropagation(); toggleTrackRoll(track.name); }}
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

      {selectedTrack && (
        <div className="track-list__inspector">
          <div className="track-list__inspector-head">
            <div>
              <div className="track-list__inspector-label">选中轨道建议</div>
              <div className="track-list__inspector-title">{getInstrumentName(selectedTrack)}</div>
            </div>
            <span>{selectedTrack.midiChannel === 9 ? 'Ch.10' : `Ch.${selectedTrack.midiChannel + 1}`}</span>
          </div>

          <div className="track-list__inspector-grid">
            <div>
              <span>轨道</span>
              <strong>{selectedTrack.name}</strong>
            </div>
            <div>
              <span>功能</span>
              <strong>{getTrackSubtitle(selectedTrack) || TRACK_TYPE_LABELS[selectedTrack.type] || selectedTrack.type}</strong>
            </div>
            <div>
              <span>音色 / 乐器</span>
              <strong>{selectedGuide?.instrument || selectedTrack.instrument?.name || selectedTrack.programName || '-'}</strong>
            </div>
            <div>
              <span>推荐 VST</span>
              <strong>{selectedGuide?.suggestedVST || '-'}</strong>
            </div>
          </div>

          {selectedTrack.behavior && (
            <div className="track-list__inspector-note">
              <span>写法</span>
              <p>{selectedTrack.behavior}</p>
            </div>
          )}

          {selectedGuide?.mixNotes && (
            <div className="track-list__inspector-note">
              <span>混音</span>
              <p>{selectedGuide.mixNotes}</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
