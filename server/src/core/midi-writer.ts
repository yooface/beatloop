// MIDI Writer — assembles Type 1 MIDI file from TrackBuilders

import { writeUint16BE, writeUint32BE } from './midi-helpers';
import { TrackBuilder } from './track-builder';

export class MidiWriter {
  private tracks: TrackBuilder[] = [];
  private ppq: number;

  constructor(ppq: number = 480) {
    this.ppq = ppq;
  }

  addTrack(track: TrackBuilder): this {
    this.tracks.push(track);
    return this;
  }

  build(): Buffer {
    const trackData = this.tracks.map(t => t.build());
    const chunks: Buffer[] = [];

    // Header chunk: "MThd" + length(6) + format(1) + ntrks + division
    const header = Buffer.alloc(14);
    header.write('MThd', 0, 'ascii');
    header.writeUInt32BE(6, 4);
    header.writeUInt16BE(1, 8);   // Type 1 (multi-track)
    header.writeUInt16BE(trackData.length, 10);
    header.writeUInt16BE(this.ppq, 12);
    chunks.push(header);

    // Track chunks
    for (const data of trackData) {
      const trackHeader = Buffer.alloc(8);
      trackHeader.write('MTrk', 0, 'ascii');
      trackHeader.writeUInt32BE(data.length, 4);
      chunks.push(trackHeader);
      chunks.push(Buffer.from(data));
    }

    return Buffer.concat(chunks);
  }
}
