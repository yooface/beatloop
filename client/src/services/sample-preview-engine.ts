type KitMap = Record<string, { filePath: string; keyRootMidi: number }>;

export class SamplePreviewEngine {
  private ctx: AudioContext | null = null;
  private buffers = new Map<string, AudioBuffer>();
  private activeSources: AudioBufferSourceNode[] = [];
  private masterGain: GainNode | null = null;
  private timerId: ReturnType<typeof setTimeout> | null = null;
  private posTimerId: ReturnType<typeof setInterval> | null = null;
  private playing = false;
  private bpm = 120;
  private totalBeats = 0;
  private onTick: ((beat: number) => void) | null = null;

  get isPlaying() { return this.playing; }

  private getCtx(): AudioContext {
    if (!this.ctx) this.ctx = new AudioContext();
    return this.ctx;
  }

  async loadFiles(filePaths: string[]): Promise<void> {
    const ctx = this.getCtx();
    for (const url of filePaths) {
      if (this.buffers.has(url)) continue;
      try {
        const r = await fetch(url);
        const buf = await ctx.decodeAudioData(await r.arrayBuffer());
        this.buffers.set(url, buf);
      } catch { /* skip */ }
    }
  }

  async loadDefaults(): Promise<KitMap> {
    try {
      const resp = await fetch('/api/one-shots/defaults');
      const data = await resp.json();
      const kit: KitMap = { ...(data.byRole || {}), ...(data.byName || {}) };
      const ctx = this.getCtx();
      const urls = new Set(Object.values(kit).map((v: any) => v.filePath));
      for (const url of urls) {
        if (!this.buffers.has(url)) {
          try {
            const r = await fetch(url);
            const buf = await ctx.decodeAudioData(await r.arrayBuffer());
            this.buffers.set(url, buf);
          } catch { /* skip */ }
        }
      }
      return kit;
    } catch { return {}; }
  }

  private loop = false;
  setLoop(loop: boolean) { this.loop = loop; }
  onStep(cb: (beat: number) => void) { this.onTick = cb; }

  private clearTimers() {
    if (this.timerId) { clearTimeout(this.timerId); this.timerId = null; }
    if (this.posTimerId) { clearInterval(this.posTimerId); this.posTimerId = null; }
  }

  private killSources() {
    for (const src of this.activeSources) { try { src.stop(); } catch { /* */ } }
    this.activeSources = [];
  }

  stop(notify = true) {
    this.playing = false;
    // Disconnect master gain to instantly silence everything (including future-scheduled sources)
    if (this.masterGain) {
      try { this.masterGain.disconnect(); } catch { /* */ }
    }
    this.killSources();
    this.clearTimers();
    if (notify && this.onTick) this.onTick(-1);
  }

  play(
    tracks: { type: string; programName?: string; instrument?: { name?: string; programName?: string }; notes: { beat: number; duration: number; midiNote: number; velocity: number }[] }[],
    kit: KitMap,
    bpm: number,
    startBeat = 0,
  ) {
    // Silent cleanup — no callback to avoid React race condition
    this.killSources();
    this.clearTimers();

    this.playing = true;
    this.bpm = bpm;
    const ctx = this.getCtx();
    if (ctx.state === 'suspended') ctx.resume();

    // Recreate master gain for this playback session
    if (this.masterGain) { try { this.masterGain.disconnect(); } catch { /* */ } }
    this.masterGain = ctx.createGain();
    this.masterGain.gain.value = 0.7;
    this.masterGain.connect(ctx.destination);

    const secPerBeat = 60 / bpm;
    const startTime = ctx.currentTime + 0.05;

    let maxBeat = 0;
    for (const track of tracks) {
      for (const note of track.notes) {
        const end = note.beat + note.duration;
        if (end > maxBeat) maxBeat = end;
      }
    }
    this.totalBeats = Math.ceil(maxBeat) + 1;

    for (const track of tracks) {
      const instName = track.instrument?.name;
      let kitEntry = (instName ? (kit[instName] || kit[instName.toLowerCase()]) : undefined)
        || kit[track.type] || kit[track.type?.toLowerCase()]
        || (track.programName ? (kit[track.programName] || kit[track.programName.toLowerCase()]) : undefined);
      if (!kitEntry) {
        console.debug(`[Preview] 轨道 "${track.type}" 未匹配到音色 — inst:${instName || '-'} prog:${track.programName || '-'} kitKeys:${Object.keys(kit).filter(k => k.includes(track.type) || k.includes(instName || '')).join(',') || '无相关key'}`);
        continue;
      }
      const buf = this.buffers.get(kitEntry.filePath);
      if (!buf) {
        console.debug(`[Preview] 轨道 "${track.type}" 音色文件未解码: ${kitEntry.filePath}`);
        continue;
      }

      for (const note of track.notes) {
        if (note.velocity <= 0) continue;
        const noteEndBeat = note.beat + note.duration;
        if (noteEndBeat <= startBeat) continue;

        const effectiveBeat = Math.max(note.beat, startBeat);
        const noteStart = startTime + (effectiveBeat - startBeat) * secPerBeat;
        const noteEnd = startTime + (noteEndBeat - startBeat) * secPerBeat;

        const src = ctx.createBufferSource();
        const gain = ctx.createGain();
        src.buffer = buf;
        src.playbackRate.value = Math.pow(2, (note.midiNote - (kitEntry.keyRootMidi ?? 60)) / 12);

        const vel = note.velocity / 127;
        gain.gain.setValueAtTime(0, noteStart);
        gain.gain.linearRampToValueAtTime(vel * 0.7, noteStart + 0.003);
        gain.gain.setValueAtTime(vel * 0.7, noteEnd - 0.02);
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
    }

    // Position tracking — use AudioContext clock to stay in sync with audio scheduling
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
        }
        return;
      }
      if (onTick) onTick(beat);
    }, 50);
  }
}
