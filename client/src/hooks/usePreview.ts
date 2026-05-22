import { useState, useCallback, useRef, useEffect } from 'react';
import type { CompositionPlan, CompositionTrack } from '../types/composition';
import { SamplePreviewEngine } from '../services/sample-preview-engine';

type KitMap = Record<string, { filePath: string; keyRootMidi: number }>;

export function usePreview() {
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentBeat, setCurrentBeat] = useState(0);
  const [loadedPlan, setLoadedPlan] = useState<CompositionPlan | null>(null);
  const [soloTracks, setSoloTracks] = useState<Set<string>>(new Set());
  const [muteTracks, setMuteTracks] = useState<Set<string>>(new Set());
  const [loop, setLoopState] = useState(false);
  const engineRef = useRef<SamplePreviewEngine | null>(null);
  const kitRef = useRef<KitMap>({});
  const compositionRef = useRef<CompositionPlan | null>(null);
  const bpmRef = useRef<number>(80);
  const soloRef = useRef<Set<string>>(new Set());
  const muteRef = useRef<Set<string>>(new Set());
  const loopRef = useRef(false);
  const pausedBeatRef = useRef(0);
  const isPlayingRef = useRef(false);

  // Init engine + load default samples once
  useEffect(() => {
    const engine = new SamplePreviewEngine();
    engineRef.current = engine;
    engine.onStep((beat) => {
      if (beat >= 0) {
        pausedBeatRef.current = beat;
      } else {
        // Playback ended or stopped — reset for next play
        pausedBeatRef.current = 0;
        setIsPlaying(false);
        isPlayingRef.current = false;
      }
      setCurrentBeat(beat);
    });
    engine.loadDefaults().then(kit => { kitRef.current = kit; });
    return () => { engine.stop(); };
  }, []);

  const load = useCallback((plan: CompositionPlan) => {
    compositionRef.current = plan;
    setLoadedPlan(plan);
    bpmRef.current = plan.meta.bpm;
    soloRef.current = new Set();
    muteRef.current = new Set();
    setSoloTracks(new Set());
    setMuteTracks(new Set());
    pausedBeatRef.current = 0;
    setIsPlaying(false);
    isPlayingRef.current = false;
    setCurrentBeat(0);
    engineRef.current?.stop();

    // Load style-specific instruments (async, will be ready for preview)
    fetch(`/api/styles/${plan.meta.subStyle}/instruments`)
      .then(r => r.json())
      .then(data => {
        const instruments = data.instruments || {};
        const newKit = { ...kitRef.current };
        for (const [role, info] of Object.entries(instruments) as [string, any][]) {
          newKit[role] = { filePath: info.filePath, keyRootMidi: info.key_root_midi };
        }
        kitRef.current = newKit;
      })
      .catch(() => {});
  }, []);

  const play = useCallback(() => {
    const engine = engineRef.current;
    const plan = compositionRef.current;
    if (!engine || !plan) return;

    engine.stop();

    // Filter tracks by solo/mute
    const filteredTracks = plan.tracks.filter(track => {
      if (soloRef.current.size > 0) return soloRef.current.has(track.name);
      if (muteRef.current.has(track.name)) return false;
      return true;
    });

    const tracks = filteredTracks.map(t => ({
      type: t.type,
      programName: t.programName,
      midiChannel: t.midiChannel,
      notes: t.notes,
    }));

    engine.setLoop(loopRef.current);
    engine.play(tracks, kitRef.current, plan.meta.bpm, pausedBeatRef.current);

    setIsPlaying(true);
    isPlayingRef.current = true;
  }, []);

  const pause = useCallback(() => {
    // Save current beat before stopping
    // currentBeat is updated by onTick, but might be stale — read from ref
    pausedBeatRef.current = pausedBeatRef.current; // keep from last pause
    // Actually, let onTick update this
    engineRef.current?.stop();
    setIsPlaying(false);
    isPlayingRef.current = false;
  }, []);

  const stop = useCallback(() => {
    engineRef.current?.stop();
    pausedBeatRef.current = 0;
    setIsPlaying(false);
    isPlayingRef.current = false;
    setCurrentBeat(0);
  }, []);

  const toggleSolo = useCallback((trackName: string) => {
    const next = new Set(soloRef.current);
    if (next.has(trackName)) {
      next.delete(trackName);
    } else {
      next.add(trackName);
    }
    soloRef.current = next;
    setSoloTracks(next);
  }, []);

  const toggleMute = useCallback((trackName: string) => {
    const next = new Set(muteRef.current);
    if (next.has(trackName)) {
      next.delete(trackName);
    } else {
      next.add(trackName);
    }
    muteRef.current = next;
    setMuteTracks(next);
  }, []);

  const setVolume = useCallback((_vol: number) => {
    // Volume control via master gain — could be added to engine
  }, []);

  const setLoop = useCallback((v: boolean) => {
    loopRef.current = v;
    setLoopState(v);
  }, []);

  return {
    isPlaying, currentBeat, loadedPlan, load, play, pause, stop,
    toggleSolo, toggleMute, setVolume, setLoop, loop,
    soloTracks, muteTracks,
  };
}
