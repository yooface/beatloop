import { useState } from 'react';
import { PartitionOutlined } from '@ant-design/icons';
import type { CompositionTrack, ChordEntry } from '../../types/composition';
import PianoRoll from './PianoRoll';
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
  chords: '和弦', melody: '主旋律', counterMelody: '反旋律', bass: '贝斯',
  pad: '铺底', fx: '音效', kick: '底鼓', snare: '军鼓', clap: '拍手',
  hihat: '踩镲', percussion: '打击乐', drumKit: '鼓组', riser: '上升音效',
  oneShot: '单发音色',
};

export default function TrackList({ tracks, soloTracks, muteTracks, onSolo, onMute, chordProgression, bars, bpm }: Props) {
  const [pianoRollOpen, setPianoRollOpen] = useState(false);

  return (
    <div className="track-list">
      <div className="track-list__title">轨道列表</div>

      {chordProgression && chordProgression.length > 0 && (
        <div className="track-list__chords">
          <span className="track-list__chords-label">和弦:</span>
          {chordProgression.map((c, i) => (
            <span key={i} className="track-list__chord-pill">{c.chord}</span>
          ))}
        </div>
      )}

      <div className="track-list__items">
        {tracks.map((track, idx) => {
          const hasSolo = soloTracks.size > 0;
          const isSoloed = soloTracks.has(track.name);
          const isMuted = muteTracks.has(track.name);
          const isAudible = hasSolo ? isSoloed : !isMuted;

          return (
            <div
              key={idx}
              className={`track-list__track ${!isAudible ? 'track-list__track--muted' : ''} ${isSoloed ? 'track-list__track--soloed' : ''}`}
            >
              <div className="track-list__track-info">
                <div className="track-list__track-name">{track.name}</div>
                <div className="track-list__track-meta">
                  {TRACK_TYPE_LABELS[track.type] || track.type}
                  {track.programName ? ` · ${track.programName}` : ''}
                  {track.midiChannel === 9 ? ' · Ch.10 (鼓)' : ` · Ch.${track.midiChannel + 1}`}
                  <span className="track-list__note-count">{track.notes.length} 音符</span>
                </div>
              </div>
              <div className="track-list__actions">
                <button
                  onClick={() => onSolo(track.name)}
                  className={`track-list__action ${isSoloed ? 'track-list__action--solo' : ''}`}
                >S</button>
                <button
                  onClick={() => onMute(track.name)}
                  className={`track-list__action ${isMuted ? 'track-list__action--mute' : ''}`}
                >M</button>
                <button
                  onClick={() => setPianoRollOpen(!pianoRollOpen)}
                  className={`track-list__action ${pianoRollOpen ? 'track-list__action--active' : ''}`}
                  title="MIDI 钢琴窗"
                >
                  <PartitionOutlined />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {pianoRollOpen && (
        <PianoRoll tracks={tracks} bars={bars} bpm={bpm} />
      )}
    </div>
  );
}
