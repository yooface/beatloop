import React, { useMemo, useState } from 'react';
import { Stage, Layer, Rect, Text, Line } from 'react-konva';
import { Icon } from '@iconify/react';
import type { CompositionTrack } from '../../types/composition';
import './PianoRoll.scss';

interface Props {
  tracks: CompositionTrack[];
  bars: number;
  bpm: number;
  filterTrack?: string;
}

const KEY_WIDTH = 80;
const HEADER_H = 28;
const ROW_H = 22;
const PX_PER_BEAT = 38;
const NOTE_MIN_H = 6;

const WHITE_KEYS = new Set([0, 2, 4, 5, 7, 9, 11]);
const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

export const TRACK_COLORS: Record<string, string> = {
  chords: '#1677ff', melody: '#1DB954', counterMelody: '#52c41a',
  bass: '#722ed1', pad: '#13c2c2', fx: '#f759ab',
  kick: '#fa8c16', snare: '#fa541c', clap: '#faad14',
  hihat: '#fadb14', percussion: '#eb2f96', drumKit: '#fa8c16',
  riser: '#2f54eb', oneShot: '#a0d911',
};

export function getTrackColor(type: string): string {
  return TRACK_COLORS[type] || '#999';
}

function midiToNoteName(n: number): string {
  const octave = Math.floor(n / 12) - 1;
  return `${NOTE_NAMES[n % 12]}${octave}`;
}

function PianoRollContent({ tracks, bars, filterTrack, fullscreen, onCloseFull }: Props & { fullscreen?: boolean; onCloseFull?: () => void }) {
  const { displayTracks, allNotes, minNote, maxNote, noteSpan, totalBeats } = useMemo(() => {
    const displayTracks = filterTrack
      ? tracks.filter(t => t.name === filterTrack)
      : tracks;

    const allNotes = displayTracks.flatMap(t =>
      t.notes.map(n => ({ ...n, type: t.type, trackName: t.name })),
    );

    if (allNotes.length === 0) {
      return { displayTracks, allNotes, minNote: 60, maxNote: 72, noteSpan: 13, totalBeats: bars * 4 };
    }

    const minNote = Math.max(0, Math.min(...allNotes.map(n => n.midiNote)) - 5);
    const maxNote = Math.min(127, Math.max(...allNotes.map(n => n.midiNote)) + 5);
    const noteSpan = maxNote - minNote + 1;
    const totalBeats = bars * 4;

    return { displayTracks, allNotes, minNote, maxNote, noteSpan, totalBeats };
  }, [tracks, bars, filterTrack]);

  if (allNotes.length === 0) {
    return <div className="piano-roll__empty">{filterTrack ? '该轨道暂无音符数据' : '暂无音符数据'}</div>;
  }

  // Fullscreen: scale dimensions to fill viewport, with sane limits
  const fsRowH = fullscreen ? Math.min(32, Math.max(22, Math.floor((window.innerHeight - 140) / noteSpan))) : ROW_H;
  const fsPxBeat = fullscreen ? Math.max(38, Math.floor((window.innerWidth - KEY_WIDTH - 24) / totalBeats)) : PX_PER_BEAT;
  const rowH = fullscreen ? fsRowH : ROW_H;
  const pxBeat = fullscreen ? fsPxBeat : PX_PER_BEAT;

  const gridWidth = totalBeats * pxBeat;
  const pianoHeight = noteSpan * rowH;
  const scrollMaxH = fullscreen ? 'calc(100vh - 48px)' : '320px';

  // Piano keys data
  const pianoKeys = useMemo(() => {
    const keys: Array<{ y: number; midiNote: number; isWhite: boolean }> = [];
    for (let i = 0; i < noteSpan; i++) {
      const midiNote = maxNote - i;
      const y = i * rowH;
      const isWhite = WHITE_KEYS.has(midiNote % 12);
      keys.push({ y, midiNote, isWhite });
    }
    return keys;
  }, [maxNote, noteSpan, rowH]);

  // Grid lines
  const gridLines = useMemo(() => {
    const lines: Array<{ x: number; isBar: boolean }> = [];
    for (let beat = 0; beat <= totalBeats; beat++) {
      const x = beat * pxBeat;
      const isBar = beat % 4 === 0;
      lines.push({ x, isBar });
    }
    return lines;
  }, [totalBeats, pxBeat]);

  // Note rects
  const noteRects = useMemo(() => {
    const pad = Math.max(2, Math.floor(rowH * 0.1));
    const noteH = Math.max(rowH - pad * 2, NOTE_MIN_H);
    return displayTracks.flatMap(track =>
      track.notes.map((note, i) => {
        const x = note.beat * pxBeat;
        const w = Math.max(note.duration * pxBeat, 3);
        const y = (maxNote - note.midiNote) * rowH + pad;
        const h = noteH;
        const color = getTrackColor(track.type);
        return { x, y, w, h, color, vel: note.velocity, key: `${track.name}-${i}` };
      }),
    );
  }, [displayTracks, maxNote, rowH, pxBeat]);

  const [vx0, vx1] = [0, 999999];

  return (
    <div className={`piano-roll__content ${fullscreen ? 'piano-roll__content--full' : ''}`}>
      {fullscreen && (
        <div className="piano-roll__full-header">
          <span>{filterTrack ? `${filterTrack} — MIDI 钢琴窗` : '总览 — MIDI 钢琴窗'}</span>
          <button className="piano-roll__full-close" onClick={onCloseFull}>
            <Icon icon="mdi:fullscreen-exit" /> 退出全屏
          </button>
        </div>
      )}
      <div
        className="piano-roll__scroll"
        style={{ maxHeight: scrollMaxH }}
      >
        <div className="piano-roll__inner" style={{ minWidth: '100%' }}>
          {/* Piano keys (sticky left) */}
          <div className="piano-roll__piano-fixed">
            <div style={{ height: HEADER_H, background: '#252525', borderBottom: '1px solid #333' }} />
            <Stage width={KEY_WIDTH} height={pianoHeight}>
              <Layer>
                <Rect x={0} y={0} width={KEY_WIDTH} height={pianoHeight} fill="#1a1a1a" listening={false} />
                {pianoKeys.map(k => (
                  <Rect
                    key={k.midiNote}
                    x={0} y={k.y}
                    width={KEY_WIDTH} height={rowH}
                    fill={k.isWhite ? '#2a2a2a' : '#1e1e1e'}
                    stroke="#333" strokeWidth={0.5}
                  />
                ))}
                {pianoKeys.map(k => {
                  const fs = Math.min(12, Math.max(9, rowH * 0.45));
                  return (
                  <Text
                    key={`label-${k.midiNote}`}
                    x={4} y={k.y + (rowH - fs) / 2}
                    text={midiToNoteName(k.midiNote)}
                    fontSize={fs} fontFamily="monospace"
                    fill={k.isWhite ? '#999' : '#777'}
                    width={KEY_WIDTH - 8} align="right"
                    listening={false}
                  />
                )})}
                <Line
                  points={[KEY_WIDTH - 0.5, 0, KEY_WIDTH - 0.5, pianoHeight]}
                  stroke="#444" strokeWidth={1} listening={false}
                />
              </Layer>
            </Stage>
          </div>

          {/* Note grid */}
          <div className="piano-roll__grid-area">
            <div className="piano-roll__bar-header" style={{ width: gridWidth }}>
              {Array.from({ length: bars }, (_, i) => (
                <span key={i} style={{ width: 4 * pxBeat, textAlign: 'center', display: 'inline-block' }}>
                  {i + 1}
                </span>
              ))}
            </div>
            <div style={{ position: 'relative' }}>
              <Stage width={gridWidth} height={pianoHeight}>
                <Layer>
                  {pianoKeys.map(k => (
                    <Rect
                      key={`row-${k.midiNote}`}
                      x={0} y={k.y}
                      width={gridWidth} height={rowH}
                      fill={k.isWhite ? '#2a2a2a' : '#1e1e1e'}
                      stroke="#333" strokeWidth={0.3}
                      listening={false}
                    />
                  ))}
                  {gridLines.map(l => {
                    if (l.x < vx0 || l.x > vx1) return null;
                    return l.isBar ? (
                      <Line
                        key={`bar-${l.x}`}
                        points={[l.x, 0, l.x, pianoHeight]}
                        stroke="#555" strokeWidth={1}
                        listening={false}
                      />
                    ) : (
                      <Line
                        key={`beat-${l.x}`}
                        points={[l.x, 0, l.x, pianoHeight]}
                        stroke="#2a2a2a" strokeWidth={0.5}
                        listening={false}
                      />
                    );
                  })}
                </Layer>
                <Layer>
                  {noteRects.map(n => {
                    const velAlpha = 0.15 + (n.vel / 127) * 0.3;
                    return (
                      <React.Fragment key={n.key}>
                        <Rect
                          x={n.x + 1} y={n.y}
                          width={Math.max(n.w - 2, 1)} height={n.h}
                          fill={n.color} opacity={0.85}
                        />
                        <Rect
                          x={n.x + 3} y={n.y + 1}
                          width={Math.max(n.w - 6, 1)} height={Math.max(n.h - 2, 1)}
                          fill="white" opacity={velAlpha}
                        />
                      </React.Fragment>
                    );
                  })}
                </Layer>
              </Stage>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function PianoRoll(props: Props) {
  const [fullscreen, setFullscreen] = useState(false);

  if (fullscreen) {
    return (
      <div className="piano-roll piano-roll--fullscreen">
        <PianoRollContent {...props} fullscreen onCloseFull={() => setFullscreen(false)} />
      </div>
    );
  }

  return (
    <div className="piano-roll">
      <button
        className="piano-roll__fs-btn"
        title="全屏"
        onClick={() => setFullscreen(true)}
      >
        <Icon icon="mdi:fullscreen" />
      </button>
      <PianoRollContent {...props} />
    </div>
  );
}
