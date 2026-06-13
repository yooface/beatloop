import { makeAutoObservable, runInAction } from 'mobx';
import type { CompositionPlan } from '../types/composition';
import { SamplePreviewEngine } from '../services/sample-preview-engine';

const PLAYER_VOLUME_KEY = 'beat-inspiration-player-volume';
const DEFAULT_VOLUME = 0.78;

type KitMap = Record<string, { filePath: string; keyRootMidi: number }>;

function addKitAliases(kit: KitMap, role: string, entry: { filePath: string; keyRootMidi: number }) {
  const normalized = role.toLowerCase().replace(/\s+/g, '');
  if (normalized === '808' || normalized === '808sub' || normalized.includes('808sub') || normalized.includes('808bass')) {
    kit['808'] = entry;
    kit['808 Sub'] = entry;
    kit['808 Sub / Low End'] = entry;
  }
}

export type PlayerStatus = 'idle' | 'loading' | 'ready' | 'playing' | 'paused' | 'error';

export interface PlayerLoadOptions {
  title?: string;
  subtitle?: string;
  source?: 'generated' | 'history' | 'idea' | 'detail';
  fileName?: string;
  resultId?: string;
  historyId?: number;
  isStarred?: boolean;
  autoPlay?: boolean;
}

function titleFromPlan(plan: CompositionPlan) {
  return plan.meta.subStyle || plan.meta.style || 'Beat Loop';
}

function subtitleFromPlan(plan: CompositionPlan) {
  return `${plan.meta.key} · ${plan.meta.bpm} BPM · ${plan.meta.bars} bars`;
}

function totalBeatsFromPlan(plan: CompositionPlan) {
  const trackEnd = plan.tracks.reduce((max, track) => {
    const trackMax = track.notes.reduce((innerMax, note) => Math.max(innerMax, note.beat + note.duration), 0);
    return Math.max(max, trackMax);
  }, 0);
  const metaBeats = plan.meta.bars * plan.meta.timeSignature.numerator;
  return Math.max(metaBeats, Math.ceil(trackEnd));
}

function clampVolume(value: number) {
  return Math.max(0, Math.min(1, value));
}

function readSavedVolume() {
  const raw = localStorage.getItem(PLAYER_VOLUME_KEY);
  if (!raw) return DEFAULT_VOLUME;
  const volume = Number(raw);
  return Number.isFinite(volume) ? clampVolume(volume) : DEFAULT_VOLUME;
}

class PlayerStore {
  status: PlayerStatus = 'idle';
  currentPlan: CompositionPlan | null = null;
  title = '';
  subtitle = '';
  source: PlayerLoadOptions['source'] = 'detail';
  fileName?: string;
  resultId?: string;
  historyId?: number;
  isStarred = false;
  currentBeat = 0;
  totalBeats = 0;
  loop = false;
  volume = readSavedVolume();
  error: string | null = null;
  soloTracks = new Set<string>();
  muteTracks = new Set<string>();

  private engine = new SamplePreviewEngine();
  private kit: KitMap = {};
  private readyPromise: Promise<void> | null = null;
  private loadVersion = 0;
  private endedHandler: (() => void | Promise<void>) | null = null;

  constructor() {
    makeAutoObservable(this, {}, { autoBind: true });
    this.engine.setVolume(this.volume);
    this.engine.onStep((beat) => {
      runInAction(() => {
        if (beat >= 0) {
          this.currentBeat = beat;
          if (this.status !== 'playing') this.status = 'playing';
          return;
        }
        this.currentBeat = 0;
        this.status = this.currentPlan ? 'ready' : 'idle';
      });
    });
    this.engine.onEnded(() => {
      void this.endedHandler?.();
    });
    void this.ensureReady();
  }

  get isPlaying() {
    return this.status === 'playing';
  }

  get isLoading() {
    return this.status === 'loading';
  }

  get hasPlan() {
    return Boolean(this.currentPlan);
  }

  get bpm() {
    return this.currentPlan?.meta.bpm || 120;
  }

  async ensureReady() {
    if (!this.readyPromise) {
      this.readyPromise = this.engine.loadDefaults().then(kit => {
        this.kit = kit;
      });
    }
    await this.readyPromise;
  }

  async load(plan: CompositionPlan, options: PlayerLoadOptions = {}) {
    const version = ++this.loadVersion;
    this.engine.stop(false);
    this.status = 'loading';
    this.error = null;
    this.currentPlan = plan;
    this.title = options.title || titleFromPlan(plan);
    this.subtitle = options.subtitle || subtitleFromPlan(plan);
    this.source = options.source || 'detail';
    this.fileName = options.fileName;
    this.resultId = options.resultId;
    this.historyId = options.historyId;
    this.isStarred = options.isStarred || false;
    this.currentBeat = 0;
    this.totalBeats = totalBeatsFromPlan(plan);
    this.soloTracks = new Set();
    this.muteTracks = new Set();

    try {
      await this.ensureReady();
      await this.loadStyleInstruments(plan);
      if (version !== this.loadVersion) return;
      this.status = 'ready';
      if (options.autoPlay) this.play();
    } catch (error) {
      if (version !== this.loadVersion) return;
      this.error = error instanceof Error ? error.message : '播放器加载失败';
      this.status = 'error';
    }
  }

  async loadAndPlay(plan: CompositionPlan, options: PlayerLoadOptions = {}) {
    await this.load(plan, { ...options, autoPlay: true });
  }

  setEndedHandler(handler: (() => void | Promise<void>) | null) {
    this.endedHandler = handler;
  }

  play() {
    if (!this.currentPlan || this.status === 'loading') return;
    const plan = this.currentPlan;
    const filteredTracks = plan.tracks.filter(track => {
      if (this.soloTracks.size > 0) return this.soloTracks.has(track.name);
      return !this.muteTracks.has(track.name);
    });
    const tracks = filteredTracks.map(track => ({
      type: track.type,
      programName: track.programName,
      instrument: track.instrument,
      midiChannel: track.midiChannel,
      notes: track.notes,
    }));

    this.engine.setLoop(this.loop);
    this.engine.play(tracks, this.kit, plan.meta.bpm, this.currentBeat);
    this.status = 'playing';
  }

  pause() {
    if (this.status !== 'playing') return;
    this.engine.stop(false);
    this.status = 'paused';
  }

  toggle() {
    if (this.status === 'playing') {
      this.pause();
    } else {
      this.play();
    }
  }

  stop() {
    this.engine.stop(false);
    this.currentBeat = 0;
    this.status = this.currentPlan ? 'ready' : 'idle';
  }

  seek(beat: number) {
    this.currentBeat = Math.max(0, Math.min(this.totalBeats, beat));
    if (this.status === 'playing') {
      this.engine.stop(false);
      this.status = 'paused';
      this.play();
    }
  }

  setLoop(value: boolean) {
    this.loop = value;
    this.engine.setLoop(value);
  }

  setVolume(value: number) {
    this.volume = clampVolume(value);
    this.engine.setVolume(this.volume);
    localStorage.setItem(PLAYER_VOLUME_KEY, String(this.volume));
  }

  toggleSolo(trackName: string) {
    const next = new Set(this.soloTracks);
    next.has(trackName) ? next.delete(trackName) : next.add(trackName);
    this.soloTracks = next;
    this.restartIfPlaying();
  }

  toggleMute(trackName: string) {
    const next = new Set(this.muteTracks);
    next.has(trackName) ? next.delete(trackName) : next.add(trackName);
    this.muteTracks = next;
    this.restartIfPlaying();
  }

  private restartIfPlaying() {
    if (this.status !== 'playing') return;
    this.engine.stop(false);
    this.status = 'paused';
    this.play();
  }

  private async loadStyleInstruments(plan: CompositionPlan) {
    try {
      const resp = await fetch(`/api/styles/${plan.meta.subStyle}/instruments`);
      const data = await resp.json();
      const instruments = data.instruments || {};
      const nextKit = { ...this.kit };
      const filesToLoad = new Set<string>();

      for (const [role, info] of Object.entries(instruments) as [string, any][]) {
        if (!info?.filePath) continue;
        const entry = { filePath: info.filePath, keyRootMidi: info.keyRootMidi ?? info.key_root_midi ?? 60 };
        nextKit[role] = entry;
        addKitAliases(nextKit, role, entry);
        filesToLoad.add(info.filePath);
      }

      this.kit = nextKit;
      if (filesToLoad.size > 0) await this.engine.loadFiles([...filesToLoad]);
    } catch {
      // 风格音色缺失时继续使用默认 kit/GM 音源。
    }
  }
}

export const playerStore = new PlayerStore();
