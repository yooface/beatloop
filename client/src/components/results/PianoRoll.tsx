import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Stage, Layer, Rect, Text, Line } from 'react-konva';
import { Icon } from '@iconify/react';
import { observer } from 'mobx-react-lite';
import { themeStore } from '../../stores/theme.store';
import type { CompositionPlan, CompositionTrack } from '../../types/composition';
import './PianoRoll.scss';

interface Props {
  tracks: CompositionTrack[];
  bars: number;
  bpm: number;
  noteColor?: string;
  filterTrack?: string;
  playheadBeat?: number;
  showPlayhead?: boolean;
  fillHeight?: boolean;
  midiId?: string;
  midiFileName?: string;
  compositionPlan?: CompositionPlan;
}

const KEY_WIDTH = 80;
const HEADER_H = 28;
const ROW_H = 22;
const PX_PER_BEAT = 38;
const MAX_PX_PER_BEAT = 120;
const NOTE_MIN_H = 6;

const WHITE_KEYS = new Set([0, 2, 4, 5, 7, 9, 11]);
const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const DRUM_TYPES = new Set(['kick', '808', 'snare', 'clap', 'hihat', 'percussion', 'drumKit', 'oh', 'crash', 'cowbell', 'tom', 'ride', 'rimshot', 'tambourine', 'shaker', 'perc']);

export const TRACK_COLORS: Record<string, string> = {
  chords: '#1677ff',
  melody: '#1DB954',
  counterMelody: '#52c41a',
  bass: '#722ed1',
  pad: '#13c2c2',
  fx: '#f759ab',
  kick: '#fa8c16',
  808: '#722ed1',
  snare: '#fa541c',
  clap: '#faad14',
  hihat: '#fadb14',
  percussion: '#eb2f96',
  drumKit: '#fa8c16',
  oh: '#13c2c2',
  crash: '#eb2f96',
  cowbell: '#faad14',
  tom: '#fa541c',
  ride: '#fadb14',
  rimshot: '#fa8c16',
  tambourine: '#a0d911',
  shaker: '#52c41a',
  perc: '#722ed1',
  riser: '#2f54eb',
  oneShot: '#a0d911',
};

export function getTrackColor(type: string): string {
  return TRACK_COLORS[type] || '#999';
}

function midiToNoteName(n: number): string {
  const octave = Math.floor(n / 12) - 1;
  return `${NOTE_NAMES[n % 12]}${octave}`;
}

async function fetchMidiBytesForDrag(id?: string, compositionPlan?: CompositionPlan): Promise<number[]> {
  const response = id
    ? await fetch(`/api/generate/${encodeURIComponent(id)}/download`)
    : await fetch('/api/generate/download-from-json', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ compositionPlan }),
    });
  if (!response.ok) throw new Error(`MIDI 准备失败（${response.status}）`);
  return Array.from(new Uint8Array(await response.arrayBuffer()));
}

function darkColors() {
  return {
    headerBg: '#252525',
    pianoBg: '#1a1a1a',
    whiteKey: '#2a2a2a',
    blackKey: '#1e1e1e',
    gridStroke: '#333',
    barStroke: '#555',
    beatStroke: '#2a2a2a',
    separator: '#444',
    labelWhite: '#999',
    labelBlack: '#777',
  };
}

function lightColors() {
  return {
    headerBg: '#e8e4db',
    pianoBg: '#f5f3ee',
    whiteKey: '#ffffff',
    blackKey: '#e8e4db',
    gridStroke: '#d9d5cc',
    barStroke: '#c4bfb4',
    beatStroke: '#e8e4db',
    separator: '#d9d5cc',
    labelWhite: '#8c887e',
    labelBlack: '#a09b90',
  };
}

const PianoRollContent = observer(function PianoRollContent({
  tracks,
  bars,
  noteColor,
  filterTrack,
  playheadBeat,
  showPlayhead,
  fillHeight,
  fullscreen,
  onCloseFull,
}: Props & { fullscreen?: boolean; onCloseFull?: () => void }) {
  const colors = themeStore.isLight ? lightColors() : darkColors();
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const [containerWidth, setContainerWidth] = useState(window.innerWidth - KEY_WIDTH - 12);
  const [zoomPxBeat, setZoomPxBeat] = useState<number | null>(null);

  const { displayTracks, allNotes, minNote, maxNote, noteSpan, totalBeats, realNoteMid, realFirstBeat } = useMemo(() => {
    const displayTracks = filterTrack ? tracks.filter(t => t.name === filterTrack) : tracks;
    const allNotes = displayTracks.flatMap(track =>
      track.notes.map(note => ({ ...note, type: track.type, trackName: track.name })),
    );

    if (allNotes.length === 0) {
      return { displayTracks, allNotes, minNote: 60, maxNote: 72, noteSpan: 13, totalBeats: bars * 4, realNoteMid: 66, realFirstBeat: 0 };
    }

    const realMin = Math.max(0, Math.min(...allNotes.map(n => n.midiNote)));
    const realMax = Math.min(127, Math.max(...allNotes.map(n => n.midiNote)));
    const realNoteMid = Math.round((realMin + realMax) / 2);
    const realFirstBeat = Math.max(0, Math.min(...allNotes.map(n => n.beat)));

    if (fullscreen) {
      const minNote = 24;  // C1
      const maxNote = 108; // C8
      const noteSpan = maxNote - minNote + 1;
      const totalBeats = bars * 4;
      return { displayTracks, allNotes, minNote, maxNote, noteSpan, totalBeats, realNoteMid, realFirstBeat };
    }

    const isDrumOnly = displayTracks.length > 0 && displayTracks.every(track => DRUM_TYPES.has(track.type));
    let minNote = Math.max(0, realMin - 5);
    let maxNote = Math.min(127, realMax + 5);

    if (isDrumOnly) {
      minNote = Math.min(minNote, 24); // C1
      maxNote = Math.max(maxNote, 48); // C3
    } else {
      const minSpan = 25;
      const currentSpan = maxNote - minNote + 1;
      if (currentSpan < minSpan) {
        const extra = minSpan - currentSpan;
        minNote = Math.max(0, minNote - Math.floor(extra / 2));
        maxNote = Math.min(127, maxNote + Math.ceil(extra / 2));
      }
    }

    const noteSpan = maxNote - minNote + 1;
    const totalBeats = bars * 4;

    return { displayTracks, allNotes, minNote, maxNote, noteSpan, totalBeats, realNoteMid, realFirstBeat };
  }, [tracks, bars, filterTrack, fullscreen]);

  useLayoutEffect(() => {
    const element = scrollRef.current;
    if (!element) return undefined;

    const updateWidth = () => setContainerWidth(element.clientWidth);
    updateWidth();

    const observer = new ResizeObserver(updateWidth);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const rowH = ROW_H;
  const fittedPxBeat = Math.max(PX_PER_BEAT, Math.floor(Math.max(0, containerWidth - KEY_WIDTH) / totalBeats));
  const pxBeat = fullscreen
    ? fittedPxBeat
    : Math.max(fittedPxBeat, zoomPxBeat || fittedPxBeat);
  const gridWidth = Math.max(totalBeats * pxBeat, Math.max(0, containerWidth - KEY_WIDTH));
  const pianoHeight = noteSpan * rowH;
  const scrollMaxH = fullscreen || fillHeight ? undefined : '320px';
  const playheadX = typeof playheadBeat === 'number'
    ? Math.max(0, Math.min(totalBeats, playheadBeat)) * pxBeat
    : null;
  const zoomMin = Math.round(fittedPxBeat);
  const zoomMax = Math.max(MAX_PX_PER_BEAT, fittedPxBeat);
  const zoomValue = Math.round(pxBeat);

  useEffect(() => {
    if (allNotes.length === 0) return;
    const element = scrollRef.current;
    if (!element) return;

    const frame = requestAnimationFrame(() => {
      const noteY = (maxNote - realNoteMid) * rowH;
      const targetTop = Math.max(0, noteY - element.clientHeight / 2);
      const targetLeft = Math.max(0, KEY_WIDTH + realFirstBeat * pxBeat - element.clientWidth * 0.2);
      element.scrollTo({
        top: targetTop,
        left: targetLeft,
        behavior: fullscreen ? 'instant' as ScrollBehavior : 'smooth',
      });
    });
    return () => cancelAnimationFrame(frame);
  }, [allNotes.length, filterTrack, fullscreen, maxNote, pxBeat, realFirstBeat, realNoteMid, rowH]);

  const pianoKeys = useMemo(() => {
    const keys: Array<{ y: number; midiNote: number; isWhite: boolean }> = [];
    for (let i = 0; i < noteSpan; i++) {
      const midiNote = maxNote - i;
      keys.push({
        y: i * rowH,
        midiNote,
        isWhite: WHITE_KEYS.has(midiNote % 12),
      });
    }
    return keys;
  }, [maxNote, noteSpan, rowH]);

  const gridLines = useMemo(() => {
    const lines: Array<{ x: number; isBar: boolean }> = [];
    for (let beat = 0; beat <= totalBeats; beat++) {
      lines.push({ x: beat * pxBeat, isBar: beat % 4 === 0 });
    }
    return lines;
  }, [totalBeats, pxBeat]);

  const noteRects = useMemo(() => {
    const pad = Math.max(2, Math.floor(rowH * 0.1));
    const noteH = Math.max(rowH - pad * 2, NOTE_MIN_H);

    return displayTracks.flatMap(track =>
      track.notes.map((note, index) => ({
        x: note.beat * pxBeat,
        y: (maxNote - note.midiNote) * rowH + pad,
        w: Math.max(note.duration * pxBeat, 3),
        h: noteH,
        color: noteColor || getTrackColor(track.type),
        vel: note.velocity,
        key: `${track.name}-${index}`,
      })),
    );
  }, [displayTracks, maxNote, noteColor, rowH, pxBeat]);

  useEffect(() => {
    const element = scrollRef.current;
    if (!element || !showPlayhead || playheadX === null) return;

    const visibleLeft = element.scrollLeft + KEY_WIDTH;
    const visibleRight = element.scrollLeft + element.clientWidth;
    const targetX = KEY_WIDTH + playheadX;
    const rightTrigger = visibleLeft + (visibleRight - visibleLeft) * 0.76;
    const leftTrigger = visibleLeft + (visibleRight - visibleLeft) * 0.18;

    if (targetX > rightTrigger || targetX < leftTrigger) {
      element.scrollTo({
        left: Math.max(0, targetX - element.clientWidth * 0.36),
        behavior: 'smooth',
      });
    }
  }, [playheadX, showPlayhead]);

  const adjustZoom = (delta: number) => {
    setZoomPxBeat(Math.max(zoomMin, Math.min(zoomMax, zoomValue + delta)));
  };

  if (allNotes.length === 0) {
    return <div className="piano-roll__empty">{filterTrack ? '该轨道暂无音符数据' : '暂无音符数据'}</div>;
  }

  return (
    <div className={`piano-roll__content ${fullscreen ? 'piano-roll__content--full' : ''}`}>
      {fullscreen && (
        <div className="piano-roll__full-header">
          <span>{filterTrack ? `${filterTrack} - MIDI 钢琴窗` : '总览 - MIDI 钢琴窗'}</span>
          <button className="piano-roll__full-close" onClick={onCloseFull} onDragStart={event => event.stopPropagation()}>
            <Icon icon="mdi:fullscreen-exit" /> 退出全屏
          </button>
        </div>
      )}

      <div ref={scrollRef} className="piano-roll__scroll" style={scrollMaxH ? { maxHeight: scrollMaxH } : undefined}>
        <div className="piano-roll__inner" style={{ minWidth: '100%' }}>
          <div className="piano-roll__piano-fixed">
            <div style={{ height: HEADER_H, background: colors.headerBg, borderBottom: `1px solid ${colors.separator}` }} />
            <Stage width={KEY_WIDTH} height={pianoHeight}>
              <Layer>
                <Rect x={0} y={0} width={KEY_WIDTH} height={pianoHeight} fill={colors.pianoBg} listening={false} />
                {pianoKeys.map(key => (
                  <Rect
                    key={key.midiNote}
                    x={0}
                    y={key.y}
                    width={KEY_WIDTH}
                    height={rowH}
                    fill={key.isWhite ? colors.whiteKey : colors.blackKey}
                    stroke={colors.gridStroke}
                    strokeWidth={0.5}
                  />
                ))}
                {pianoKeys.map(key => {
                  const fs = Math.min(12, Math.max(9, rowH * 0.45));
                  return (
                    <Text
                      key={`label-${key.midiNote}`}
                      x={4}
                      y={key.y + (rowH - fs) / 2}
                      text={midiToNoteName(key.midiNote)}
                      fontSize={fs}
                      fontFamily="monospace"
                      fill={key.isWhite ? colors.labelWhite : colors.labelBlack}
                      width={KEY_WIDTH - 8}
                      align="right"
                      listening={false}
                    />
                  );
                })}
                <Line
                  points={[KEY_WIDTH - 0.5, 0, KEY_WIDTH - 0.5, pianoHeight]}
                  stroke={colors.separator}
                  strokeWidth={1}
                  listening={false}
                />
              </Layer>
            </Stage>
          </div>

          <div className="piano-roll__grid-area">
            <div className="piano-roll__bar-header" style={{ width: gridWidth }}>
              {Array.from({ length: bars }, (_, index) => (
                <span key={index} style={{ width: 4 * pxBeat, textAlign: 'center', display: 'inline-block' }}>
                  {index + 1}
                </span>
              ))}
              <div className="piano-roll__zoom-control" title="调整 MIDI 宽度" onDragStart={event => event.stopPropagation()}>
                <button type="button" aria-label="缩小 MIDI 宽度" onClick={() => adjustZoom(-8)}>
                  <Icon icon="mdi:minus" />
                </button>
                <input
                  aria-label="调整 MIDI 宽度"
                  type="range"
                  min={zoomMin}
                  max={zoomMax}
                  value={zoomValue}
                  onChange={event => setZoomPxBeat(Number(event.target.value))}
                />
                <button type="button" aria-label="放大 MIDI 宽度" onClick={() => adjustZoom(8)}>
                  <Icon icon="mdi:plus" />
                </button>
              </div>
            </div>

            <Stage width={gridWidth} height={pianoHeight}>
              <Layer>
                {pianoKeys.map(key => (
                  <Rect
                    key={`row-${key.midiNote}`}
                    x={0}
                    y={key.y}
                    width={gridWidth}
                    height={rowH}
                    fill={key.isWhite ? colors.whiteKey : colors.blackKey}
                    stroke={colors.gridStroke}
                    strokeWidth={0.3}
                    listening={false}
                  />
                ))}
                {gridLines.map(line => (
                  <Line
                    key={line.isBar ? `bar-${line.x}` : `beat-${line.x}`}
                    points={[line.x, 0, line.x, pianoHeight]}
                    stroke={line.isBar ? colors.barStroke : colors.beatStroke}
                    strokeWidth={line.isBar ? 1 : 0.5}
                    listening={false}
                  />
                ))}
              </Layer>
              <Layer>
                {noteRects.map(note => {
                  const velAlpha = 0.15 + (note.vel / 127) * 0.3;
                  return (
                    <React.Fragment key={note.key}>
                      <Rect
                        x={note.x + 1}
                        y={note.y}
                        width={Math.max(note.w - 2, 1)}
                        height={note.h}
                        fill={note.color}
                        opacity={0.85}
                      />
                      <Rect
                        x={note.x + 3}
                        y={note.y + 1}
                        width={Math.max(note.w - 6, 1)}
                        height={Math.max(note.h - 2, 1)}
                        fill="white"
                        opacity={velAlpha}
                      />
                    </React.Fragment>
                  );
                })}
              </Layer>
              {showPlayhead && playheadX !== null && (
                <Layer>
                  <Line
                    points={[playheadX, 0, playheadX, pianoHeight]}
                    stroke="#ffffff"
                    strokeWidth={2}
                    opacity={0.92}
                    shadowColor="black"
                    shadowBlur={4}
                    listening={false}
                  />
                  <Rect
                    x={Math.max(0, playheadX - 5)}
                    y={0}
                    width={10}
                    height={8}
                    fill="#ffffff"
                    opacity={0.95}
                    listening={false}
                  />
                </Layer>
              )}
            </Stage>
          </div>
        </div>
      </div>
    </div>
  );
});

const PianoRoll = observer(function PianoRoll(props: Props) {
  const [fullscreen, setFullscreen] = useState(false);
  const [dragToken, setDragToken] = useState<string>();
  const [isStagingMidi, setIsStagingMidi] = useState(false);
  const [isDraggingMidi, setIsDraggingMidi] = useState(false);
  const [midiDragError, setMidiDragError] = useState(false);
  const isDesktop = Boolean(window.beatLoopDesktop?.midi);
  const resolvedFileName = props.midiFileName || 'beat-loop.mid';

  useEffect(() => {
    if (!isDesktop || (!props.midiId && !props.compositionPlan)) return undefined;

    let active = true;
    let stagedToken: string | undefined;
    setDragToken(undefined);
    setIsStagingMidi(true);
    setMidiDragError(false);

    void fetchMidiBytesForDrag(props.midiId, props.compositionPlan).then(midiBytes => window.beatLoopDesktop?.midi.stage({
      fileName: resolvedFileName,
      midiBytes,
    })).then(result => {
      if (!result) throw new Error('桌面拖拽服务不可用');
      stagedToken = result.token;
      if (active) setDragToken(result.token);
      else window.beatLoopDesktop?.midi.release(result.token);
    }).catch(() => {
      if (active) {
        setDragToken(undefined);
        setMidiDragError(true);
      }
    }).finally(() => {
      if (active) setIsStagingMidi(false);
    });

    return () => {
      active = false;
      if (stagedToken) window.beatLoopDesktop?.midi.release(stagedToken);
    };
  }, [isDesktop, props.midiId, props.compositionPlan, resolvedFileName]);

  const handleDragStart = (event: React.DragEvent<HTMLDivElement>) => {
    if (!dragToken) {
      event.preventDefault();
      return;
    }
    // Electron 需要取消浏览器的默认拖拽，再由主进程发起真实文件拖放。
    event.preventDefault();
    setIsDraggingMidi(true);
    window.beatLoopDesktop?.midi.startDrag(dragToken);
  };

  const handleDragEnd = () => setIsDraggingMidi(false);

  if (fullscreen) {
    return (
      <div
        className={`piano-roll piano-roll--fullscreen${dragToken ? ' piano-roll--daw-ready' : ''}${isStagingMidi ? ' piano-roll--daw-staging' : ''}${isDraggingMidi ? ' piano-roll--daw-dragging' : ''}${midiDragError ? ' piano-roll--daw-error' : ''}`}
        draggable={Boolean(dragToken)}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
        title={dragToken ? '拖动钢琴窗至 DAW，即可导入 MIDI' : undefined}
      >
        {isDesktop && <div className="piano-roll__daw-drag-feedback"><Icon icon={midiDragError ? 'mdi:alert-circle-outline' : 'mdi:file-music-outline'} /><span>{midiDragError ? 'MIDI 准备失败，请重新生成后再试' : isDraggingMidi ? resolvedFileName : '拖到 DAW 导入 MIDI'}</span></div>}
        <PianoRollContent {...props} fullscreen onCloseFull={() => setFullscreen(false)} />
      </div>
    );
  }

  return (
    <div
      className={`piano-roll${props.fillHeight ? ' piano-roll--fill-height' : ''}${dragToken ? ' piano-roll--daw-ready' : ''}${isStagingMidi ? ' piano-roll--daw-staging' : ''}${isDraggingMidi ? ' piano-roll--daw-dragging' : ''}${midiDragError ? ' piano-roll--daw-error' : ''}`}
      draggable={Boolean(dragToken)}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
      title={dragToken ? '拖动钢琴窗至 DAW，即可导入 MIDI' : undefined}
    >
      {isDesktop && <div className="piano-roll__daw-drag-feedback"><Icon icon={midiDragError ? 'mdi:alert-circle-outline' : 'mdi:file-music-outline'} /><span>{midiDragError ? 'MIDI 准备失败，请重新生成后再试' : isDraggingMidi ? resolvedFileName : '拖到 DAW 导入 MIDI'}</span></div>}
      <button className="piano-roll__fs-btn" title="全屏" onClick={() => setFullscreen(true)} onDragStart={event => event.stopPropagation()}>
        <Icon icon="mdi:fullscreen" />
      </button>
      <PianoRollContent {...props} />
    </div>
  );
});

export default PianoRoll;
