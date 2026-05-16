import type { CompositionTrack, ChordEntry } from 'shared';

interface Props {
  tracks: CompositionTrack[];
  soloTracks: Set<string>;
  muteTracks: Set<string>;
  onSolo: (name: string) => void;
  onMute: (name: string) => void;
  chordProgression?: ChordEntry[];
}

const TRACK_TYPE_LABELS: Record<string, string> = {
  chords: '和弦', melody: '主旋律', counterMelody: '反旋律', bass: '贝斯',
  pad: '铺底', fx: '音效', kick: '底鼓', snare: '军鼓', clap: '拍手',
  hihat: '踩镲', percussion: '打击乐', drumKit: '鼓组', riser: '上升音效',
  oneShot: '单发音色',
};

export default function TrackList({ tracks, soloTracks, muteTracks, onSolo, onMute, chordProgression }: Props) {
  return (
    <div style={{ background: 'var(--bg-secondary)', borderRadius: 'var(--radius-lg)', padding: 20, border: '1px solid var(--border)' }}>
      <div style={{ fontWeight: 600, marginBottom: 16, fontSize: '16px' }}>轨道列表</div>

      {/* Chord progression display */}
      {chordProgression && chordProgression.length > 0 && (
        <div style={{
          marginBottom: 16, padding: 12,
          background: 'var(--bg-primary)', borderRadius: 'var(--radius-md)',
          display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center',
        }}>
          <span style={{ fontSize: '12px', color: 'var(--text-tertiary)', marginRight: 4 }}>和弦:</span>
          {chordProgression.map((c, i) => (
            <span key={i} style={{
              padding: '3px 10px',
              background: 'var(--accent-muted)',
              color: 'var(--accent-primary)',
              borderRadius: 'var(--radius-sm)',
              fontSize: '13px',
              fontWeight: 600,
            }}>
              {c.chord}
            </span>
          ))}
        </div>
      )}

      {/* Track list */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
        {tracks.map((track, idx) => {
          const hasSolo = soloTracks.size > 0;
          const isSoloed = soloTracks.has(track.name);
          const isMuted = muteTracks.has(track.name);
          const isAudible = hasSolo ? isSoloed : !isMuted;

          return (
            <div
              key={idx}
              style={{
                display: 'flex', alignItems: 'center', gap: 10,
                padding: '8px 12px',
                background: isAudible ? 'var(--bg-primary)' : 'var(--bg-primary)',
                borderRadius: 'var(--radius-md)',
                opacity: isAudible ? 1 : 0.4,
                border: isSoloed ? '1px solid var(--accent-primary)' : '1px solid transparent',
              }}
            >
              {/* Track info */}
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-primary)' }}>
                  {track.name}
                </div>
                <div style={{ fontSize: '11px', color: 'var(--text-tertiary)', marginTop: 1 }}>
                  {TRACK_TYPE_LABELS[track.type] || track.type}
                  {track.programName ? ` · ${track.programName}` : ''}
                  {track.midiChannel === 9 ? ' · Ch.10 (鼓)' : ` · Ch.${track.midiChannel + 1}`}
                  <span style={{ marginLeft: 8 }}>{track.notes.length} 音符</span>
                </div>
              </div>

              {/* Solo / Mute */}
              <button
                onClick={() => onSolo(track.name)}
                style={{
                  ...actionBtnStyle,
                  background: isSoloed ? 'var(--accent-primary)' : 'var(--bg-tertiary)',
                  color: isSoloed ? '#000' : 'var(--text-secondary)',
                }}
              >
                S
              </button>
              <button
                onClick={() => onMute(track.name)}
                style={{
                  ...actionBtnStyle,
                  background: isMuted ? 'var(--error)' : 'var(--bg-tertiary)',
                  color: isMuted ? '#fff' : 'var(--text-secondary)',
                }}
              >
                M
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}

const actionBtnStyle: React.CSSProperties = {
  width: 28,
  height: 28,
  borderRadius: 'var(--radius-sm)',
  border: 'none',
  fontSize: '11px',
  fontWeight: 700,
  cursor: 'pointer',
};
