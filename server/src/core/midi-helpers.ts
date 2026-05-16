// MIDI binary encoding helpers
// Ported from generate_lofi_beat.js

/** Encode an integer as MIDI variable-length quantity */
export function encodeVLQ(value: number): number[] {
  if (value < 0) throw new Error('VLQ must be non-negative');
  if (value === 0) return [0x00];
  const bytes: number[] = [];
  let v = value;
  while (v > 0) {
    bytes.unshift(v & 0x7f);
    v >>= 7;
  }
  for (let i = 0; i < bytes.length - 1; i++) {
    bytes[i] |= 0x80;
  }
  return bytes;
}

export function writeUint16BE(value: number): number[] {
  return [(value >> 8) & 0xff, value & 0xff];
}

export function writeUint32BE(value: number): number[] {
  return [
    (value >> 24) & 0xff,
    (value >> 16) & 0xff,
    (value >> 8) & 0xff,
    value & 0xff,
  ];
}

export function writeBytes(buf: number[], ...arrays: number[][]): void {
  for (const arr of arrays) {
    for (const b of arr) buf.push(b);
  }
}

/** Convert a beat position to ticks (absolute, PPQ * beat) */
export function beatToTick(beat: number, ppq: number = 480): number {
  return Math.round(beat * ppq);
}

/** Convert MIDI note number to frequency (Hz) */
export function midiNoteToHz(note: number): number {
  return 440 * Math.pow(2, (note - 69) / 12);
}

/** Check if a MIDI channel is the reserved GM drum channel */
export function isDrumChannel(channel: number): boolean {
  return channel === 9; // 0-indexed
}
