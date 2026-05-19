// usePreview — Web Audio API sine-wave preview engine
import { useState, useCallback, useRef } from 'react';
import type { CompositionPlan, CompositionTrack } from 'shared';

const OSC_TYPES: Record<string, OscillatorType> = {
  bass: 'triangle',
  kick: 'sine',
  snare: 'triangle',
  clap: 'triangle',
  hihat: 'square',
  percussion: 'triangle',
  chords: 'sine',
  pad: 'sine',
  melody: 'triangle',
  counterMelody: 'triangle',
  fx: 'sawtooth',
  riser: 'sawtooth',
};

interface ScheduledNode {
  osc: OscillatorNode;
  gain: GainNode;
}

export function usePreview() {
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentBeat, setCurrentBeat] = useState(0);
  const ctxRef = useRef<AudioContext | null>(null);
  const nodesRef = useRef<ScheduledNode[]>([]);
  const masterGainRef = useRef<GainNode | null>(null);
  const rafRef = useRef<number>(0);
  const startTimeRef = useRef<number>(0);
  const bpmRef = useRef<number>(80);
  const compositionRef = useRef<CompositionPlan | null>(null);
  const soloRef = useRef<Set<string>>(new Set());
  const muteRef = useRef<Set<string>>(new Set());
  const pausedBeatRef = useRef<number>(0);
  const isPlayingRef = useRef(false);
  const stopRef = useRef<() => void>(() => {});

  const getCtx = useCallback(() => {
    if (!ctxRef.current) {
      ctxRef.current = new AudioContext();
      masterGainRef.current = ctxRef.current.createGain();
      masterGainRef.current.gain.value = 0.5;
      masterGainRef.current.connect(ctxRef.current.destination);
    }
    return ctxRef.current;
  }, []);

  const clearNodes = useCallback(() => {
    for (const n of nodesRef.current) {
      try { n.osc.stop(); } catch { /* already stopped */ }
      n.osc.disconnect();
      n.gain.disconnect();
    }
    nodesRef.current = [];
  }, []);

  const scheduleTrack = useCallback((track: CompositionTrack, ctx: AudioContext, bpm: number) => {
    const secPerBeat = 60 / bpm;
    const now = ctx.currentTime + 0.05; // slight lead to avoid scheduling in the past
    const offsetBeats = pausedBeatRef.current;
    const nodes: ScheduledNode[] = [];

    const oscType = OSC_TYPES[track.type] || 'sine';

    for (const note of track.notes) {
      const startBeat = note.beat - offsetBeats;
      if (startBeat < -1) continue; // Skip notes way in the past
      if (startBeat < 0 && startBeat + note.duration > 0) {
        // Note already partially played, join mid-note or skip
        continue;
      }

      const noteStart = Math.max(0, now + startBeat * secPerBeat);
      const noteEnd = noteStart + note.duration * secPerBeat;

      const freq = 440 * Math.pow(2, (note.midiNote - 69) / 12);

      const osc = ctx.createOscillator();
      osc.type = oscType;
      osc.frequency.setValueAtTime(freq, noteStart);

      const gain = ctx.createGain();
      const peak = (note.velocity / 127) * 0.25;
      gain.gain.setValueAtTime(0, noteStart);
      gain.gain.linearRampToValueAtTime(peak, noteStart + 0.005);
      gain.gain.setValueAtTime(peak, noteStart + note.duration * secPerBeat * 0.7);
      gain.gain.exponentialRampToValueAtTime(0.001, noteEnd);

      osc.connect(gain);
      gain.connect(masterGainRef.current!);

      osc.start(noteStart);
      osc.stop(noteEnd + 0.05);

      nodes.push({ osc, gain });
    }

    nodesRef.current.push(...nodes);
  }, []);

  const load = useCallback((plan: CompositionPlan) => {
    compositionRef.current = plan;
    bpmRef.current = plan.meta.bpm;
    soloRef.current = new Set();
    muteRef.current = new Set();
    pausedBeatRef.current = 0;
    setIsPlaying(false);
    isPlayingRef.current = false;
    setCurrentBeat(0);
    clearNodes();
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
  }, [clearNodes]);

  const play = useCallback(() => {
    const ctx = getCtx();
    if (ctx.state === 'suspended') ctx.resume();

    const plan = compositionRef.current;
    if (!plan) return;

    clearNodes();

    for (const track of plan.tracks) {
      // Respect solo/mute
      if (soloRef.current.size > 0 && !soloRef.current.has(track.name)) continue;
      if (muteRef.current.has(track.name)) continue;
      scheduleTrack(track, ctx, plan.meta.bpm);
    }

    startTimeRef.current = ctx.currentTime;
    setIsPlaying(true);
    isPlayingRef.current = true;

    const updateBeat = () => {
      if (!isPlayingRef.current) return; // stopped via pause/stop
      const elapsed = ctx.currentTime - startTimeRef.current;
      const beat = pausedBeatRef.current + elapsed * (bpmRef.current / 60);
      setCurrentBeat(beat);
      if (beat < plan.meta.bars * plan.meta.timeSignature.numerator + 1) {
        rafRef.current = requestAnimationFrame(updateBeat);
      } else {
        stopRef.current();
      }
    };
    rafRef.current = requestAnimationFrame(updateBeat);
  }, [getCtx, clearNodes, scheduleTrack]);

  const pause = useCallback(() => {
    setIsPlaying(false);
    isPlayingRef.current = false;
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    pausedBeatRef.current = currentBeat;
    clearNodes();
  }, [currentBeat, clearNodes]);

  const stop = useCallback(() => {
    setIsPlaying(false);
    isPlayingRef.current = false;
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    pausedBeatRef.current = 0;
    setCurrentBeat(0);
    clearNodes();
  }, [clearNodes]);

  stopRef.current = stop;

  const toggleSolo = useCallback((trackName: string) => {
    if (soloRef.current.has(trackName)) {
      soloRef.current.delete(trackName);
    } else {
      soloRef.current.add(trackName);
    }
  }, []);

  const toggleMute = useCallback((trackName: string) => {
    if (muteRef.current.has(trackName)) {
      muteRef.current.delete(trackName);
    } else {
      muteRef.current.add(trackName);
    }
  }, []);

  const setVolume = useCallback((vol: number) => {
    if (masterGainRef.current) {
      masterGainRef.current.gain.value = Math.max(0, Math.min(1, vol));
    }
  }, []);

  const soloTracks = soloRef.current;
  const muteTracks = muteRef.current;

  return {
    isPlaying, currentBeat, load, play, pause, stop,
    toggleSolo, toggleMute, setVolume,
    soloTracks, muteTracks,
  };
}
