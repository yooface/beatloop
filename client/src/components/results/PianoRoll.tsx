import { useRef, useEffect } from 'react';
import type { CompositionTrack } from '../../types/composition';
import './PianoRoll.scss';

interface Props {
  tracks: CompositionTrack[];
  bars: number;
  bpm: number;
}

const PIANO_WIDTH = 64;
const HEADER_HEIGHT = 22;
const ROW_HEIGHT = 16;
const PX_PER_BEAT = 32;
const NOTE_MIN_HEIGHT = 4;

const WHITE_KEY_NOTES = [0, 2, 4, 5, 7, 9, 11];
const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

const TRACK_COLORS: Record<string, string> = {
  chords: '#1677ff', melody: '#1DB954', counterMelody: '#52c41a',
  bass: '#722ed1', pad: '#13c2c2', fx: '#f759ab',
  kick: '#fa8c16', snare: '#fa541c', clap: '#faad14',
  hihat: '#fadb14', percussion: '#eb2f96', drumKit: '#fa8c16',
  riser: '#2f54eb', oneShot: '#a0d911',
};

function getColor(type: string): string {
  return TRACK_COLORS[type] || '#999';
}

function midiToNoteName(n: number): string {
  const octave = Math.floor(n / 12) - 1;
  const name = NOTE_NAMES[n % 12];
  return `${name}${octave}`;
}

export default function PianoRoll({ tracks, bars }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const allNotes = tracks.flatMap(t => t.notes.map(n => ({ ...n, type: t.type, trackName: t.name })));
  if (allNotes.length === 0) return <div className="piano-roll__empty">该轨道暂无音符数据</div>;

  const minNote = Math.max(0, Math.min(...allNotes.map(n => n.midiNote)) - 6);
  const maxNote = Math.min(127, Math.max(...allNotes.map(n => n.midiNote)) + 6);
  const noteSpan = maxNote - minNote + 1;
  const beatsPerBar = 4; // assumption, could use timeSignature
  const totalBeats = bars * beatsPerBar;

  const canvasWidth = PIANO_WIDTH + totalBeats * PX_PER_BEAT;
  const canvasHeight = HEADER_HEIGHT + noteSpan * ROW_HEIGHT;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = canvasWidth * dpr;
    canvas.height = canvasHeight * dpr;
    canvas.style.width = `${canvasWidth}px`;
    canvas.style.height = `${canvasHeight}px`;

    const ctx = canvas.getContext('2d')!;
    ctx.scale(dpr, dpr);

    // Background
    ctx.fillStyle = '#1a1a1a';
    ctx.fillRect(0, 0, canvasWidth, canvasHeight);

    // Header background
    ctx.fillStyle = '#252525';
    ctx.fillRect(PIANO_WIDTH, 0, canvasWidth - PIANO_WIDTH, HEADER_HEIGHT);

    // Piano key area background
    ctx.fillStyle = '#1e1e1e';
    ctx.fillRect(0, HEADER_HEIGHT, PIANO_WIDTH, canvasHeight - HEADER_HEIGHT);

    // Draw key rows
    for (let i = 0; i < noteSpan; i++) {
      const midiNote = maxNote - i;
      const y = HEADER_HEIGHT + i * ROW_HEIGHT;
      const isWhite = WHITE_KEY_NOTES.includes(midiNote % 12);

      ctx.fillStyle = isWhite ? '#2a2a2a' : '#1e1e1e';
      ctx.fillRect(0, y, PIANO_WIDTH, ROW_HEIGHT);

      // Key separator line
      ctx.strokeStyle = '#333';
      ctx.lineWidth = 0.5;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(PIANO_WIDTH, y);
      ctx.stroke();

      // Note name label (only on C)
      if (midiNote % 12 === 0) {
        ctx.fillStyle = '#999';
        ctx.font = '10px monospace';
        ctx.textAlign = 'right';
        ctx.fillText(midiToNoteName(midiNote), PIANO_WIDTH - 6, y + ROW_HEIGHT - 4);
      }
    }

    // Vertical separator
    ctx.strokeStyle = '#444';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(PIANO_WIDTH, 0);
    ctx.lineTo(PIANO_WIDTH, canvasHeight);
    ctx.stroke();

    // Grid lines (beats)
    for (let beat = 0; beat <= totalBeats; beat++) {
      const x = PIANO_WIDTH + beat * PX_PER_BEAT;
      const isBar = beat % beatsPerBar === 0;
      ctx.strokeStyle = isBar ? '#444' : '#2a2a2a';
      ctx.lineWidth = isBar ? 1 : 0.5;
      ctx.beginPath();
      ctx.moveTo(x, HEADER_HEIGHT);
      ctx.lineTo(x, canvasHeight);
      ctx.stroke();

      // Bar numbers
      if (isBar) {
        ctx.fillStyle = '#888';
        ctx.font = '10px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(`${beat / beatsPerBar + 1}`, x, HEADER_HEIGHT - 6);
      }
    }

    // Draw notes (grouped by track, then sorted for depth)
    tracks.forEach(track => {
      const color = getColor(track.type);
      ctx.fillStyle = color;

      track.notes.forEach(note => {
        const x = PIANO_WIDTH + note.beat * PX_PER_BEAT;
        const w = Math.max(note.duration * PX_PER_BEAT, 2);
        const y = HEADER_HEIGHT + (maxNote - note.midiNote) * ROW_HEIGHT + 2;
        const h = Math.max(ROW_HEIGHT - 4, NOTE_MIN_HEIGHT);

        // Note body
        ctx.globalAlpha = 0.85;
        ctx.fillRect(x + 1, y, w - 2, h);

        // Velocity indicator (brightness)
        const alpha = 0.15 + (note.velocity / 127) * 0.3;
        ctx.globalAlpha = alpha;
        ctx.fillStyle = '#fff';
        ctx.fillRect(x + 3, y + 1, w - 6, h - 2);

        ctx.globalAlpha = 1;
        ctx.fillStyle = color;
      });
    });

    // Grid border
    ctx.strokeStyle = '#444';
    ctx.lineWidth = 1;
    ctx.strokeRect(PIANO_WIDTH, HEADER_HEIGHT, canvasWidth - PIANO_WIDTH, canvasHeight - HEADER_HEIGHT);
  }, [tracks, bars, canvasWidth, canvasHeight, maxNote, minNote, noteSpan, totalBeats]);

  return (
    <div className="piano-roll">
      <div className="piano-roll__scroll">
        <canvas ref={canvasRef} />
      </div>
    </div>
  );
}
