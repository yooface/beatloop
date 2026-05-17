type SampleMap = Record<string, string>;

interface DrumStep {
  pos: number; vel: number; prob?: number; ghost?: boolean; flam?: boolean;
}

interface PlayState {
  isPlaying: boolean;
  currentStep: number;
  currentBar: number;
}

export class DrumMachine {
  private ctx: AudioContext | null = null;
  private buffers: Map<string, AudioBuffer> = new Map();
  private timerId: number | null = null;
  private posTimerId: number | null = null;
  private nextStepTime = 0;
  private scheduleAhead = 0.1;
  private lookahead = 25;
  private currentStep = 0;
  private totalSteps = 16;
  private bpm = 120;
  private onTick: ((step: number, bar: number) => void) | null = null;

  get isPlaying() { return this.timerId !== null || this.posTimerId !== null; }

  private getCtx(): AudioContext {
    if (!this.ctx) this.ctx = new AudioContext();
    return this.ctx;
  }

  async loadKit(samples: SampleMap): Promise<void> {
    const ctx = this.getCtx();
    this.buffers.clear();
    for (const [name, url] of Object.entries(samples)) {
      try {
        const resp = await fetch(url);
        const arrayBuf = await resp.arrayBuffer();
        const audioBuf = await ctx.decodeAudioData(arrayBuf);
        this.buffers.set(name, audioBuf);
      } catch {
        console.warn(`Failed to load sample: ${name} (${url})`);
      }
    }
  }

  setBpm(bpm: number) { this.bpm = bpm; }

  setTotalSteps(steps: number) { this.totalSteps = steps; }

  onStep(cb: (step: number, bar: number) => void) { this.onTick = cb; }

  play() {
    if (this.isPlaying) return;
    const ctx = this.getCtx();
    if (ctx.state === 'suspended') ctx.resume();

    this.nextStepTime = ctx.currentTime;
    this.currentStep = 0;
    this.scheduler();
  }

  stop() {
    if (this.timerId) { clearTimeout(this.timerId); this.timerId = null; }
    if (this.posTimerId) { clearInterval(this.posTimerId); this.posTimerId = null; }
    this.currentStep = 0;
    if (this.onTick) this.onTick(-1, 0);
  }

  triggerSample(name: string, velocity = 1) {
    const buf = this.buffers.get(name);
    if (!buf) return;
    const ctx = this.getCtx();
    const src = ctx.createBufferSource();
    const gain = ctx.createGain();
    src.buffer = buf;
    gain.gain.value = velocity * 0.8;
    src.connect(gain);
    gain.connect(ctx.destination);
    src.start(ctx.currentTime);
  }

  playPattern(tracks: { instrument: string; steps: DrumStep[] }[]) {
    this.stop();
    const ctx = this.getCtx();
    if (ctx.state === 'suspended') ctx.resume();

    const stepDuration = 60 / this.bpm / 4;
    const startTime = ctx.currentTime + 0.05;

    // Schedule all note events
    for (const track of tracks) {
      const buf = this.buffers.get(track.instrument);
      if (!buf) continue;

      for (const step of track.steps) {
        if (step.vel <= 0) continue;
        if (Math.random() > (step.prob ?? 1)) continue;

        const time = startTime + step.pos * stepDuration;
        const src = ctx.createBufferSource();
        const gain = ctx.createGain();
        src.buffer = buf;
        const vel = step.ghost ? step.vel / 200 : step.vel / 150;
        gain.gain.value = Math.min(1, vel);
        src.connect(gain);
        gain.connect(ctx.destination);
        src.start(time);

        if (step.flam) {
          const src2 = ctx.createBufferSource();
          const gain2 = ctx.createGain();
          src2.buffer = buf;
          gain2.gain.value = Math.min(1, vel * 0.6);
          src2.connect(gain2);
          gain2.connect(ctx.destination);
          src2.start(time + 0.007);
        }
      }
    }

    // Position tracking via interval
    const startMs = performance.now();
    this.posTimerId = window.setInterval(() => {
      const elapsed = (performance.now() - startMs) / 1000;
      const step = Math.floor(elapsed / stepDuration);
      if (step >= this.totalSteps) {
        this.stop();
        return;
      }
      const bar = Math.floor(step / 16);
      if (this.onTick) this.onTick(step, bar);
    }, stepDuration * 1000 * 0.5); // Update at half-step resolution

    // Auto-stop
    const totalDuration = this.totalSteps * stepDuration;
    this.timerId = window.setTimeout(() => {
      this.stop();
    }, totalDuration * 1000 + 100);
  }

  private scheduler() {
    const ctx = this.getCtx();
    const stepDuration = 60 / this.bpm / 4;
    const stepsPerBar = 16;

    while (this.nextStepTime < ctx.currentTime + this.scheduleAhead) {
      const bar = Math.floor(this.currentStep / stepsPerBar);
      const stepInBar = this.currentStep % stepsPerBar;

      if (this.onTick) {
        const scheduledStep = this.currentStep;
        setTimeout(() => this.onTick!(scheduledStep, bar), Math.max(0, (this.nextStepTime - ctx.currentTime) * 1000));
      }

      this.nextStepTime += stepDuration;
      this.currentStep++;
      if (this.currentStep >= this.totalSteps) this.currentStep = 0;
    }

    this.timerId = window.setTimeout(() => this.scheduler(), this.lookahead);
  }
}
