type KitMap = Record<string, { filePath: string; keyRootMidi: number }>;

interface PreviewTrack {
  type: string;
  programName?: string;
  instrument?: { name?: string; programName?: string };
  midiChannel?: number;
  notes: { beat: number; duration: number; midiNote: number; velocity: number }[];
}

const DRUM_TYPES = new Set(['kick', '808', 'snare', 'clap', 'hihat', 'percussion', 'drumKit', 'oh', 'crash', 'cowbell', 'tom', 'ride', 'rimshot', 'tambourine', 'shaker', 'perc']);
const PREVIEW_OUTPUT_BOOST = 1.9;
const INTERNAL_MIX_GAIN = 0.95;
const TARGET_PREVIEW_RMS = 0.72;
const TARGET_PREVIEW_PEAK_DENSITY = 2.25;
const MIN_PREVIEW_AUTO_GAIN = 0.58;
const MAX_PREVIEW_AUTO_GAIN = 1.38;
const PREVIEW_VELOCITY_MIN = 72;
const PREVIEW_VELOCITY_MAX = 104;
const GM_SOUNDFONT_URL = import.meta.env.VITE_SOUNDFONT_URL || '/soundfonts/default.sf3';

function addKitAliases(kit: KitMap, role: string, entry: { filePath: string; keyRootMidi: number }) {
  const normalized = role.toLowerCase().replace(/\s+/g, '');
  if (normalized === '808' || normalized === '808sub' || normalized.includes('808sub') || normalized.includes('808bass')) {
    kit['808'] = entry;
    kit['808 Sub'] = entry;
    kit['808 Sub / Low End'] = entry;
  }
}

interface SynthVoice {
  attack: number;
  release: number;
  sustain: number;
  gain: number;
  filter: number;
  q: number;
  reverb: number;
  partials: { type: OscillatorType; ratio: number; level: number; detune?: number }[];
}

export class SamplePreviewEngine {
  private ctx: AudioContext | null = null;
  private buffers = new Map<string, AudioBuffer>();
  private activeSources: AudioBufferSourceNode[] = [];
  private activeOscillators: OscillatorNode[] = [];
  private activeGmTimers: ReturnType<typeof setTimeout>[] = [];
  private masterGain: GainNode | null = null;
  private volumeGain: GainNode | null = null;
  private outputLimiter: DynamicsCompressorNode | null = null;
  private reverbGain: GainNode | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private reverb: ConvolverNode | null = null;
  private timerId: ReturnType<typeof setTimeout> | null = null;
  private posTimerId: ReturnType<typeof setInterval> | null = null;
  private playing = false;
  private volume = 0.78;
  private totalBeats = 0;
  private onTick: ((beat: number) => void) | null = null;
  private onEndedCallback: (() => void) | null = null;
  private loop = false;
  private gmSynth: any | null = null;
  private gmReady = false;
  private gmLoading: Promise<boolean> | null = null;
  private playbackNormalizationGain = 1;

  get isPlaying() { return this.playing; }

  private getCtx(): AudioContext {
    if (!this.ctx) this.ctx = new AudioContext();
    return this.ctx;
  }

  private buildImpulse(ctx: AudioContext): AudioBuffer {
    const length = Math.floor(ctx.sampleRate * 1.4);
    const impulse = ctx.createBuffer(2, length, ctx.sampleRate);
    for (let channel = 0; channel < impulse.numberOfChannels; channel++) {
      const data = impulse.getChannelData(channel);
      for (let i = 0; i < length; i++) {
        const decay = Math.pow(1 - i / length, 2.2);
        data[i] = (Math.random() * 2 - 1) * decay * 0.35;
      }
    }
    return impulse;
  }

  async loadFiles(filePaths: string[]): Promise<void> {
    const ctx = this.getCtx();
    for (const url of filePaths) {
      if (this.buffers.has(url)) continue;
      try {
        const r = await fetch(url);
        const buf = await ctx.decodeAudioData(await r.arrayBuffer());
        this.buffers.set(url, buf);
      } catch {
        // Keep preview usable even when a sample is missing.
      }
    }
  }

  async loadDefaults(): Promise<KitMap> {
    const ctx = this.getCtx();
    try {
      const gmReady = this.loadGmSoundFont(ctx);
      const resp = await fetch('/api/one-shots/defaults');
      const data = await resp.json();
      const kit: KitMap = { ...(data.byRole || {}), ...(data.byName || {}) };
      for (const [role, entry] of Object.entries(kit) as [string, { filePath: string; keyRootMidi: number }][]) {
        addKitAliases(kit, role, entry);
      }
      await Promise.all([
        gmReady,
        this.loadFiles([...new Set(Object.values(kit).map((v: any) => v.filePath))]),
      ]);
      return kit;
    } catch {
      return {};
    }
  }

  setLoop(loop: boolean) { this.loop = loop; }

  private ensureVolumeGain(): GainNode {
    if (!this.volumeGain) {
      const ctx = this.getCtx();
      this.volumeGain = ctx.createGain();
      this.updateOutputGain();
      this.outputLimiter = ctx.createDynamicsCompressor();
      this.outputLimiter.threshold.value = -3;
      this.outputLimiter.knee.value = 0;
      this.outputLimiter.ratio.value = 16;
      this.outputLimiter.attack.value = 0.003;
      this.outputLimiter.release.value = 0.08;
      this.volumeGain.connect(this.outputLimiter);
      this.outputLimiter.connect(ctx.destination);
    }
    return this.volumeGain;
  }

  setVolume(volume: number) {
    this.volume = Math.max(0, Math.min(1, volume));
    this.updateOutputGain();
  }

  private updateOutputGain() {
    if (!this.volumeGain) return;
    this.volumeGain.gain.value = this.volume * PREVIEW_OUTPUT_BOOST * this.playbackNormalizationGain;
  }

  onStep(cb: (beat: number) => void) { this.onTick = cb; }
  onEnded(cb: (() => void) | null) { this.onEndedCallback = cb; }

  private clearTimers() {
    if (this.timerId) { clearTimeout(this.timerId); this.timerId = null; }
    if (this.posTimerId) { clearInterval(this.posTimerId); this.posTimerId = null; }
  }

  private killSources() {
    for (const src of this.activeSources) { try { src.stop(); } catch { /* noop */ } }
    for (const osc of this.activeOscillators) { try { osc.stop(); } catch { /* noop */ } }
    for (const timer of this.activeGmTimers) clearTimeout(timer);
    this.gmAllNotesOff();
    this.activeSources = [];
    this.activeOscillators = [];
    this.activeGmTimers = [];
  }

  stop(notify = true) {
    this.playing = false;
    if (this.masterGain) { try { this.masterGain.disconnect(); } catch { /* noop */ } }
    if (this.reverbGain) { try { this.reverbGain.disconnect(); } catch { /* noop */ } }
    if (this.reverb) { try { this.reverb.disconnect(); } catch { /* noop */ } }
    if (this.compressor) { try { this.compressor.disconnect(); } catch { /* noop */ } }
    this.killSources();
    this.clearTimers();
    if (notify && this.onTick) this.onTick(-1);
  }

  play(tracks: PreviewTrack[], kit: KitMap, bpm: number, startBeat = 0) {
    this.killSources();
    this.clearTimers();

    this.playing = true;
    const ctx = this.getCtx();
    if (ctx.state === 'suspended') ctx.resume();
    this.playbackNormalizationGain = this.calculatePlaybackNormalizationGain(tracks);

    this.compressor = ctx.createDynamicsCompressor();
    this.compressor.threshold.value = -18;
    this.compressor.knee.value = 18;
    this.compressor.ratio.value = 4;
    this.compressor.attack.value = 0.004;
    this.compressor.release.value = 0.18;

    this.masterGain = ctx.createGain();
    this.masterGain.gain.value = INTERNAL_MIX_GAIN; // 内部混音电平，末级 limiter 负责兜底。

    this.reverbGain = ctx.createGain();
    this.reverbGain.gain.value = 0.16;
    this.reverb = ctx.createConvolver();
    this.reverb.buffer = this.buildImpulse(ctx);

    const volumeGain = this.ensureVolumeGain();
    this.updateOutputGain();

    this.masterGain.connect(this.compressor);
    this.masterGain.connect(this.reverbGain);
    this.reverbGain.connect(this.reverb);
    this.reverb.connect(this.compressor);
    this.compressor.connect(volumeGain);

    const secPerBeat = 60 / bpm;
    const startTime = ctx.currentTime + 0.05;
    let maxBeat = 0;
    for (const track of tracks) {
      for (const note of track.notes) maxBeat = Math.max(maxBeat, note.beat + note.duration);
    }
    this.totalBeats = Math.ceil(maxBeat) + 1;

    for (const track of tracks) {
      const instName = track.instrument?.name;
      const kitEntry = (instName ? (kit[instName] || kit[instName.toLowerCase()]) : undefined)
        || kit[track.type] || kit[track.type?.toLowerCase()]
        || (track.programName ? (kit[track.programName] || kit[track.programName.toLowerCase()]) : undefined);
      const buf = kitEntry ? this.buffers.get(kitEntry.filePath) : undefined;
      const isDrumLike = DRUM_TYPES.has(track.type);
      const channel = isDrumLike ? 9 : Math.max(0, Math.min(15, track.midiChannel ?? 0));
      const program = this.programFromTrack(track);

      if (!isDrumLike && this.gmReady && this.gmSynth) {
        this.scheduleGmProgramChange(channel, program, startTime);
      }

      for (const note of track.notes) {
        if (note.velocity <= 0) continue;
        const noteEndBeat = note.beat + note.duration;
        if (noteEndBeat <= startBeat) continue;

        const effectiveBeat = Math.max(note.beat, startBeat);
        const noteStart = startTime + (effectiveBeat - startBeat) * secPerBeat;
        const noteEnd = startTime + (noteEndBeat - startBeat) * secPerBeat;
        // 历史记录或外部导入的旧计划也使用和新生成 MIDI 相同的安全力度窗口。
        const previewNote = isDrumLike && track.notes.length === 1 && note.velocity <= 1
          ? note
          : { ...note, velocity: Math.max(PREVIEW_VELOCITY_MIN, Math.min(PREVIEW_VELOCITY_MAX, Math.round(note.velocity))) };

        if (isDrumLike && buf && kitEntry) {
          const keyRootMidi = track.type === '808' && note.midiNote < 60 ? kitEntry.keyRootMidi : undefined;
          this.scheduleSample(ctx, buf, keyRootMidi, previewNote, noteStart, noteEnd, effectiveBeat, secPerBeat);
        } else if (this.gmReady && this.gmSynth) {
          this.scheduleGmNote(channel, previewNote, noteStart, noteEnd);
        } else {
          this.scheduleSynth(ctx, track, previewNote, noteStart, noteEnd);
        }
      }
    }

    const audioStartTime = startTime;
    const totalBeats = this.totalBeats;
    const onTick = this.onTick;

    this.posTimerId = setInterval(() => {
      if (!this.playing) { this.clearTimers(); return; }
      const elapsed = ctx.currentTime - audioStartTime;
      const beat = startBeat + elapsed * (bpm / 60);
      if (beat >= totalBeats) {
        if (this.loop) {
          this.killSources();
          this.clearTimers();
          this.play(tracks, kit, bpm, 0);
        } else {
          this.stop(true);
          this.onEndedCallback?.();
        }
        return;
      }
      if (onTick) onTick(beat);
    }, 50);
  }

  private async loadGmSoundFont(ctx: AudioContext): Promise<boolean> {
    if (this.gmLoading) return this.gmLoading;
    this.gmLoading = (async () => {
      try {
        const fontResp = await fetch(GM_SOUNDFONT_URL);
        if (!fontResp.ok) return false;
        await ctx.audioWorklet.addModule('/spessasynth/spessasynth_processor.js');
        const { WorkletSynthesizer } = await import('spessasynth_lib');
        const synth = new WorkletSynthesizer(ctx, {
          initializeReverbProcessor: true,
          initializeChorusProcessor: true,
          enableEventSystem: false,
        });
        const volumeGain = this.ensureVolumeGain();
        synth.connect(volumeGain);
        await synth.soundBankManager.addSoundBank(await fontResp.arrayBuffer(), 'main');
        await synth.isReady;
        this.gmSynth = synth;
        this.gmReady = true;
        // console.info('[Preview] GM SoundFont loaded:', GM_SOUNDFONT_URL);
        return true;
      } catch (err) {
        // console.warn('[Preview] GM SoundFont unavailable, using built-in synth fallback.', err);
        this.gmReady = false;
        this.gmSynth = null;
        return false;
      }
    })();
    return this.gmLoading;
  }

  private programFromTrack(track: PreviewTrack): number {
    const name = `${track.instrument?.name || ''} ${track.instrument?.programName || ''} ${track.programName || ''}`.toLowerCase();
    const program = (track.instrument as any)?.program;
    if (typeof program === 'number') return Math.max(0, Math.min(127, Math.round(program)));
    if (/piano/.test(name)) return 0;
    if (/rhodes|electric piano/.test(name)) return 4;
    if (/guitar/.test(name)) return 27;
    if (/bell/.test(name)) return 14;
    if (/music box/.test(name)) return 10;
    if (/glock/.test(name)) return 9;
    if (/vibra/.test(name)) return 11;
    if (/pad|warm/.test(name)) return 89;
    if (/crystal/.test(name)) return 98;
    return 0;
  }

  private previewTypeWeight(track: PreviewTrack): number {
    const type = `${track.type || ''}`.toLowerCase();
    const name = `${track.instrument?.name || ''} ${track.instrument?.programName || ''} ${track.programName || ''}`.toLowerCase();
    if (type === '808' || name.includes('808')) return 1.28;
    if (type === 'kick' || type === 'snare' || type === 'clap') return 1.18;
    if (type === 'hihat' || type === 'oh' || type === 'shaker' || type === 'tambourine') return 0.62;
    if (type.includes('crash') || type.includes('perc')) return 0.82;
    if (type.includes('pad') || name.includes('pad')) return 0.72;
    if (type.includes('melody') || type.includes('lead')) return 1.05;
    if (DRUM_TYPES.has(track.type)) return 0.95;
    return 1;
  }

  private calculatePlaybackNormalizationGain(tracks: PreviewTrack[]): number {
    const notes = tracks.flatMap(track => (track.notes || [])
      .filter(note => Number.isFinite(note.beat) && Number.isFinite(note.duration) && Number.isFinite(note.velocity) && note.velocity > 0)
      .map(note => ({ track, note })));
    if (notes.length === 0) return 1;

    const maxBeat = Math.max(...notes.map(({ note }) => note.beat + note.duration), 1);
    const totalBeats = Math.max(1, Math.ceil(maxBeat));
    let energy = 0;
    const bucketSize = 0.25;
    const buckets = Array.from({ length: Math.ceil(totalBeats / bucketSize) + 1 }, () => 0);

    for (const { track, note } of notes) {
      const velocity = Math.max(PREVIEW_VELOCITY_MIN, Math.min(PREVIEW_VELOCITY_MAX, note.velocity)) / 127;
      const duration = Math.max(0.05, Math.min(4, note.duration || 0.125));
      const weight = this.previewTypeWeight(track);
      energy += velocity * velocity * duration * weight;

      const start = Math.max(0, Math.min(buckets.length - 1, Math.floor(note.beat / bucketSize)));
      const end = Math.max(start + 1, Math.min(buckets.length, Math.ceil((note.beat + duration) / bucketSize)));
      for (let i = start; i < end; i++) buckets[i] += velocity * weight;
    }

    const rms = Math.sqrt(energy / totalBeats);
    const peakDensity = Math.max(...buckets, 0);
    if (rms <= 0) return 1;

    const rmsGain = TARGET_PREVIEW_RMS / rms;
    const peakGain = peakDensity > TARGET_PREVIEW_PEAK_DENSITY ? TARGET_PREVIEW_PEAK_DENSITY / peakDensity : MAX_PREVIEW_AUTO_GAIN;
    return Math.max(MIN_PREVIEW_AUTO_GAIN, Math.min(MAX_PREVIEW_AUTO_GAIN, Math.min(rmsGain, peakGain)));
  }

  private scheduleGmProgramChange(channel: number, program: number, startTime: number) {
    const delayMs = Math.max(0, (startTime - this.getCtx().currentTime) * 1000);
    this.activeGmTimers.push(setTimeout(() => {
      try { this.gmSynth?.programChange(channel, program); } catch { /* noop */ }
    }, delayMs));
  }

  private scheduleGmNote(
    channel: number,
    note: { midiNote: number; velocity: number },
    noteStart: number,
    noteEnd: number,
  ) {
    const ctx = this.getCtx();
    const startDelayMs = Math.max(0, (noteStart - ctx.currentTime) * 1000);
    const endDelayMs = Math.max(0, (noteEnd - ctx.currentTime) * 1000);
    this.activeGmTimers.push(setTimeout(() => {
      try { this.gmSynth?.noteOn(channel, note.midiNote, note.velocity); } catch { /* noop */ }
    }, startDelayMs));
    this.activeGmTimers.push(setTimeout(() => {
      try { this.gmSynth?.noteOff(channel, note.midiNote); } catch { /* noop */ }
    }, Math.max(endDelayMs, startDelayMs + 30)));
  }

  private gmAllNotesOff() {
    if (!this.gmSynth) return;
    for (let channel = 0; channel < 16; channel++) {
      try { this.gmSynth.controllerChange?.(channel, 123, 0); } catch { /* noop */ }
      try { this.gmSynth.stopAll?.(channel); } catch { /* noop */ }
      try { this.gmSynth.stopAllChannels?.(); } catch { /* noop */ }
    }
  }

  private scheduleSample(
    ctx: AudioContext,
    buf: AudioBuffer,
    keyRootMidi: number | undefined,
    note: { beat: number; duration: number; midiNote: number; velocity: number },
    noteStart: number,
    noteEnd: number,
    effectiveBeat: number,
    secPerBeat: number,
  ) {
    const src = ctx.createBufferSource();
    const gain = ctx.createGain();
    src.buffer = buf;
    src.playbackRate.value = keyRootMidi === undefined ? 1 : Math.pow(2, (note.midiNote - keyRootMidi) / 12);

    const vel = note.velocity / 127;
    gain.gain.setValueAtTime(0, noteStart);
    gain.gain.linearRampToValueAtTime(vel * 0.42, noteStart + 0.003);
    gain.gain.setValueAtTime(vel * 0.42, Math.max(noteStart + 0.004, noteEnd - 0.02));
    gain.gain.exponentialRampToValueAtTime(0.001, noteEnd + 0.02);

    src.connect(gain);
    gain.connect(this.masterGain!);
    src.start(noteStart, (effectiveBeat - note.beat) * secPerBeat);
    src.stop(noteEnd + 0.05);

    this.activeSources.push(src);
    src.onended = () => {
      const i = this.activeSources.indexOf(src);
      if (i >= 0) this.activeSources.splice(i, 1);
    };
  }

  private scheduleSynth(
    ctx: AudioContext,
    track: PreviewTrack,
    note: { midiNote: number; velocity: number },
    noteStart: number,
    noteEnd: number,
  ) {
    const name = `${track.instrument?.name || ''} ${track.instrument?.programName || ''} ${track.programName || ''} ${track.type}`.toLowerCase();
    const freq = 440 * Math.pow(2, (note.midiNote - 69) / 12);
    const vel = note.velocity / 127;
    const voice = this.voiceFor(name);
    const safeEnd = Math.max(noteStart + 0.04, noteEnd);

    const dry = ctx.createGain();
    const wet = ctx.createGain();
    const output = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(voice.filter, noteStart);
    filter.Q.value = voice.q;

    output.gain.setValueAtTime(0.0001, noteStart);
    output.gain.exponentialRampToValueAtTime(Math.max(0.0002, vel * voice.gain), noteStart + voice.attack);
    output.gain.setValueAtTime(Math.max(0.0002, vel * voice.gain * voice.sustain), Math.max(noteStart + voice.attack, safeEnd - voice.release));
    output.gain.exponentialRampToValueAtTime(0.0001, safeEnd + voice.release);
    dry.gain.value = 1 - voice.reverb;
    wet.gain.value = voice.reverb;

    for (const partial of voice.partials) {
      const osc = ctx.createOscillator();
      const oscGain = ctx.createGain();
      osc.type = partial.type;
      osc.frequency.setValueAtTime(freq * partial.ratio, noteStart);
      if (partial.detune) osc.detune.value = partial.detune;
      oscGain.gain.value = partial.level;
      osc.connect(oscGain);
      oscGain.connect(filter);
      osc.start(noteStart);
      osc.stop(safeEnd + voice.release + 0.03);
      this.activeOscillators.push(osc);
      osc.onended = () => {
        const i = this.activeOscillators.indexOf(osc);
        if (i >= 0) this.activeOscillators.splice(i, 1);
      };
    }

    filter.connect(output);
    output.connect(dry);
    output.connect(wet);
    dry.connect(this.masterGain!);
    wet.connect(this.reverbGain!);
  }

  private voiceFor(name: string): SynthVoice {
    if (/bell|music box|glock|celesta|vibra|crystal/.test(name)) {
      return {
        attack: 0.006,
        release: 0.9,
        sustain: 0.22,
        gain: 0.34,
        filter: 7200,
        q: 0.6,
        reverb: 0.42,
        partials: [
          { type: 'sine', ratio: 1, level: 0.9 },
          { type: 'sine', ratio: 2, level: 0.22, detune: 4 },
          { type: 'triangle', ratio: 3, level: 0.08 },
        ],
      };
    }
    if (/rhodes|electric piano|piano|keys/.test(name)) {
      return {
        attack: 0.015,
        release: 0.42,
        sustain: 0.42,
        gain: 0.3,
        filter: 3600,
        q: 0.9,
        reverb: 0.2,
        partials: [
          { type: 'sine', ratio: 1, level: 0.8 },
          { type: 'triangle', ratio: 2, level: 0.18 },
          { type: 'sine', ratio: 3, level: 0.05 },
        ],
      };
    }
    if (/guitar|pluck|dulcimer/.test(name)) {
      return {
        attack: 0.004,
        release: 0.36,
        sustain: 0.2,
        gain: 0.28,
        filter: 4200,
        q: 1.2,
        reverb: 0.18,
        partials: [
          { type: 'triangle', ratio: 1, level: 0.75 },
          { type: 'sawtooth', ratio: 1, level: 0.08, detune: -5 },
          { type: 'sine', ratio: 2, level: 0.12 },
        ],
      };
    }
    if (/pad|warm|new age|halo|sweep/.test(name)) {
      return {
        attack: 0.18,
        release: 1.1,
        sustain: 0.68,
        gain: 0.22,
        filter: 2200,
        q: 0.5,
        reverb: 0.55,
        partials: [
          { type: 'triangle', ratio: 1, level: 0.5, detune: -7 },
          { type: 'triangle', ratio: 1, level: 0.5, detune: 7 },
          { type: 'sine', ratio: 2, level: 0.1 },
        ],
      };
    }
    return {
      attack: 0.015,
      release: 0.45,
      sustain: 0.35,
      gain: 0.26,
      filter: 3800,
      q: 0.7,
      reverb: 0.22,
      partials: [
        { type: 'triangle', ratio: 1, level: 0.75 },
        { type: 'sine', ratio: 2, level: 0.16 },
      ],
    };
  }
}
