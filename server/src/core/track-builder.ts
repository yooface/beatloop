// TrackBuilder — generates a single MIDI track chunk
// Ported from generate_lofi_beat.js, zero behavior changes

import { encodeVLQ, writeBytes } from './midi-helpers';

export interface TrackEvent {
  absTick: number;
  bytes: number[];
}

export class TrackBuilder {
  readonly name: string;
  private events: TrackEvent[] = [];

  constructor(name: string) {
    this.name = name;
  }

  /** Schedule Note On + Note Off at absolute ticks */
  addNote(absTick: number, channel: number, note: number, velocity: number, durationTicks: number): this {
    this.events.push({ absTick, bytes: [0x90 | channel, note, velocity] });
    this.events.push({ absTick: absTick + durationTicks, bytes: [0x80 | channel, note, 0] });
    return this;
  }

  /** Schedule any raw MIDI event at absolute tick */
  addEventAt(tick: number, bytes: number[]): this {
    this.events.push({ absTick: tick, bytes });
    return this;
  }

  addProgramChange(tick: number, channel: number, program: number): this {
    return this.addEventAt(tick, [0xc0 | channel, program]);
  }

  addTempo(tick: number, bpm: number): this {
    const mpb = Math.round(60000000 / bpm);
    return this.addEventAt(tick, [
      0xff, 0x51, 0x03,
      (mpb >> 16) & 0xff, (mpb >> 8) & 0xff, mpb & 0xff,
    ]);
  }

  addTimeSignature(tick: number, numerator: number, denominator: number, clocksPerClick: number = 24, thirtySecondsPerQuarter: number = 8): this {
    // denominator as power of 2: 4→2, 8→3
    const denomExp = Math.log2(denominator);
    return this.addEventAt(tick, [0xff, 0x58, 0x04, numerator, denomExp, clocksPerClick, thirtySecondsPerQuarter]);
  }

  addTrackName(tick: number, name: string): this {
    const nameBytes = Array.from(Buffer.from(name, 'ascii'));
    return this.addEventAt(tick, [
      0xff, 0x03, ...encodeVLQ(nameBytes.length), ...nameBytes,
    ]);
  }

  addTextEvent(tick: number, type: number, text: string): this {
    const textBytes = Array.from(Buffer.from(text, 'ascii'));
    return this.addEventAt(tick, [
      0xff, type, ...encodeVLQ(textBytes.length), ...textBytes,
    ]);
  }

  addEndOfTrack(tick: number): this {
    return this.addEventAt(tick, [0xff, 0x2f, 0x00]);
  }

  addControlChange(tick: number, channel: number, controller: number, value: number): this {
    return this.addEventAt(tick, [0xb0 | channel, controller, value]);
  }

  addPitchBend(tick: number, channel: number, value: number): this {
    const lsb = value & 0x7f;
    const msb = (value >> 7) & 0x7f;
    return this.addEventAt(tick, [0xe0 | channel, lsb, msb]);
  }

  /** Build the track into binary MIDI data (MTrk chunk content only) */
  build(): Uint8Array {
    // Sort by absolute tick, Note Off before Note On at same tick
    this.events.sort((a, b) => {
      if (a.absTick !== b.absTick) return a.absTick - b.absTick;
      const aIsNoteOff = (a.bytes[0] & 0xf0) === 0x80;
      const bIsNoteOff = (b.bytes[0] & 0xf0) === 0x80;
      if (aIsNoteOff && !bIsNoteOff) return -1;
      if (!aIsNoteOff && bIsNoteOff) return 1;
      return 0;
    });

    const data: number[] = [];
    let lastTick = 0;
    for (const evt of this.events) {
      const delta = evt.absTick - lastTick;
      lastTick = evt.absTick;
      if (delta === 0) {
        data.push(0x00);
      } else {
        writeBytes(data, encodeVLQ(delta));
      }
      writeBytes(data, evt.bytes);
    }
    return new Uint8Array(data);
  }

  getEventCount(): number {
    return this.events.length;
  }
}
