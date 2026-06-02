import { useState, useCallback, useRef, useEffect } from 'react';
import type { CompositionPlan, CompositionTrack } from '../types/composition';
import { SamplePreviewEngine } from '../services/sample-preview-engine';

type KitMap = Record<string, { filePath: string; keyRootMidi: number }>;

function addKitAliases(kit: KitMap, role: string, entry: { filePath: string; keyRootMidi: number }) {
  const normalized = role.toLowerCase().replace(/\s+/g, '');
  if (normalized === '808' || normalized === '808sub' || normalized.includes('808sub') || normalized.includes('808bass')) {
    kit['808'] = entry;
    kit['808 Sub'] = entry;
    kit['808 Sub / Low End'] = entry;
  }
}

export function usePreview() {
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentBeat, setCurrentBeat] = useState(0);
  const [loadedPlan, setLoadedPlan] = useState<CompositionPlan | null>(null);
  const [soloTracks, setSoloTracks] = useState<Set<string>>(new Set());
  const [muteTracks, setMuteTracks] = useState<Set<string>>(new Set());
  const [loop, setLoopState] = useState(false);
  const [ready, setReady] = useState(false);
  const engineRef = useRef<SamplePreviewEngine | null>(null);
  const kitRef = useRef<KitMap>({});
  const compositionRef = useRef<CompositionPlan | null>(null);
  const bpmRef = useRef<number>(80);
  const soloRef = useRef<Set<string>>(new Set());
  const muteRef = useRef<Set<string>>(new Set());
  const loopRef = useRef(false);
  const pausedBeatRef = useRef(0);
  const isPlayingRef = useRef(false);
  const kitReadyRef = useRef(false);

  // Visual beat for display (throttled to avoid re-render on every tick)
  const visualBeatRef = useRef(0);
  const lastRenderRef = useRef(0);

  // Init engine + load default samples once
  useEffect(() => {
    const engine = new SamplePreviewEngine();
    engineRef.current = engine;
    engine.onStep((beat) => {
      if (beat >= 0) {
        pausedBeatRef.current = beat;
        visualBeatRef.current = beat;
        // Throttle React state updates to ~10fps (every 100ms)
        const now = performance.now();
        if (now - lastRenderRef.current > 100) {
          lastRenderRef.current = now;
          setCurrentBeat(beat);
        }
      } else {
        pausedBeatRef.current = 0;
        visualBeatRef.current = 0;
        setIsPlaying(false);
        isPlayingRef.current = false;
        setCurrentBeat(0);
      }
    });
    engine.loadDefaults().then(kit => {
      kitRef.current = kit;
      kitReadyRef.current = true;
      setReady(true);
    });
    return () => { engine.stop(); };
  }, []);

  const load = useCallback(async (plan: CompositionPlan) => {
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

    // Preload style-specific instruments + decode audio buffers
    try {
      const resp = await fetch(`/api/styles/${plan.meta.subStyle}/instruments`);
      const data = await resp.json();
      const instruments = data.instruments || {};
      const newKit = { ...kitRef.current };
      const filesToLoad = new Set<string>();

      for (const [role, info] of Object.entries(instruments) as [string, any][]) {
        const entry = { filePath: info.filePath, keyRootMidi: info.keyRootMidi ?? info.key_root_midi ?? 60 };
        newKit[role] = entry;
        addKitAliases(newKit, role, entry);
        filesToLoad.add(info.filePath as string);
      }
      kitRef.current = newKit;

      if (Object.keys(instruments).length === 0) {
        console.warn(`[Preview] 风格 "${plan.meta.subStyle}" 未配置音色库，使用默认音色。请在 Admin 风格管理中为各轨道角色分配 One-Shot 采样。`);
      } else {
        console.log(`[Preview] 风格 "${plan.meta.subStyle}" 加载了 ${Object.keys(instruments).length} 个音色:`, Object.keys(instruments).join(', '));
        console.log(`[Preview] Kit keys (after merge):`, Object.keys(newKit).join(', '));
      }

      // Pre-decode audio buffers for newly loaded instruments
      if (filesToLoad.size > 0 && engineRef.current) {
        await engineRef.current.loadFiles([...filesToLoad]);
      }
    } catch (err) {
      console.warn(`[Preview] 加载风格 "${plan.meta.subStyle}" 音色库失败，使用默认音色。`, err);
    }

    kitReadyRef.current = true;
    setReady(true);
  }, []);

  const play = useCallback(() => {
    const engine = engineRef.current;
    const plan = compositionRef.current;
    if (!engine || !plan) return;

    // Save resume position before stop clears it via onTick
    const resumeBeat = pausedBeatRef.current;
    engine.stop(false);

    // Filter tracks by solo/mute
    const filteredTracks = plan.tracks.filter(track => {
      if (soloRef.current.size > 0) return soloRef.current.has(track.name);
      if (muteRef.current.has(track.name)) return false;
      return true;
    });

    const tracks = filteredTracks.map(t => ({
      type: t.type,
      programName: t.programName,
      instrument: t.instrument,
      midiChannel: t.midiChannel,
      notes: t.notes,
    }));

    console.debug(`[Preview] 播放 ${tracks.length} 条轨道:`, tracks.map(t => `${t.type}(${t.instrument?.name || t.programName || '-'})`).join(', '));

    engine.setLoop(loopRef.current);
    engine.play(tracks, kitRef.current, plan.meta.bpm, resumeBeat);

    setIsPlaying(true);
    isPlayingRef.current = true;
  }, []);

  const pause = useCallback(() => {
    engineRef.current?.stop(false); // don't let onTick overwrite the saved beat
    setIsPlaying(false);
    isPlayingRef.current = false;
  }, []);

  const stop = useCallback(() => {
    engineRef.current?.stop(false);
    pausedBeatRef.current = 0;
    setIsPlaying(false);
    isPlayingRef.current = false;
    setCurrentBeat(0);
  }, []);

  const seek = useCallback((beat: number) => {
    pausedBeatRef.current = beat;
    setCurrentBeat(beat);
    if (isPlayingRef.current) {
      const engine = engineRef.current;
      const plan = compositionRef.current;
      if (!engine || !plan) return;
      engine.stop(false);
      const filteredTracks = plan.tracks.filter(track => {
        if (soloRef.current.size > 0) return soloRef.current.has(track.name);
        if (muteRef.current.has(track.name)) return false;
        return true;
      });
      const tracks = filteredTracks.map(t => ({
        type: t.type, programName: t.programName, instrument: t.instrument, midiChannel: t.midiChannel, notes: t.notes,
      }));
      engine.setLoop(loopRef.current);
      engine.play(tracks, kitRef.current, plan.meta.bpm, beat);
      setIsPlaying(true);
    }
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

  const setVolume = useCallback((vol: number) => {
    engineRef.current?.setVolume(vol);
  }, []);

  const setLoop = useCallback((v: boolean) => {
    loopRef.current = v;
    setLoopState(v);
  }, []);

  return {
    isPlaying, currentBeat, loadedPlan, load, play, pause, stop, seek,
    toggleSolo, toggleMute, setVolume, setLoop, loop, ready,
    soloTracks, muteTracks,
  };
}
