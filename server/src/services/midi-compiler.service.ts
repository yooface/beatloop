// MIDI Compiler Service — translates CompositionPlan JSON into MIDI binary
import type { CompositionPlan, CompositionTrack } from 'shared';
import { TrackBuilder, MidiWriter, beatToTick, isDrumChannel } from '../core';

export interface CompileResult {
  midiBuffer: Buffer;
  trackCount: number;
  totalNotes: number;
}

const TPB = 480; // Ticks Per Beat

export function compileCompositionToMidi(plan: CompositionPlan): CompileResult {
  const { meta, tracks, chordProgression } = plan;
  const totalTicks = meta.bars * meta.timeSignature.numerator * TPB;

  // Conductor track — contains tempo, time signature (for spec-compliant DAWs)
  // Placed LAST to avoid confusing FL Studio, which expects tempo in non-track-0
  const metaTrack = new TrackBuilder('Meta');
  metaTrack.addTrackName(0, `Beat Inspiration - ${meta.subStyle} in ${meta.key} @ ${meta.bpm}bpm`);
  metaTrack.addTempo(0, meta.bpm);
  metaTrack.addTimeSignature(0, meta.timeSignature.numerator, meta.timeSignature.denominator);
  metaTrack.addEndOfTrack(totalTicks);

  const allTracks: TrackBuilder[] = [];
  let totalNotes = 0;

  for (const track of tracks) {
    const tb = new TrackBuilder(track.name);

    // Track name
    tb.addTrackName(0, track.name);

    // Tempo + time signature at start of every instrument track
    // FL Studio looks for tempo in the first instrument track, not track 0
    tb.addTempo(0, meta.bpm);
    tb.addTimeSignature(0, meta.timeSignature.numerator, meta.timeSignature.denominator);

    // Program change (skip for drum tracks — channel 9)
    if (!isDrumChannel(track.midiChannel) && track.program !== undefined) {
      tb.addProgramChange(0, track.midiChannel, track.program);
    }

    // Control changes at tick 0
    if (track.controlChanges) {
      for (const cc of track.controlChanges) {
        const tick = beatToTick(cc.beat, TPB);
        tb.addControlChange(tick, track.midiChannel, cc.controller, cc.value);
      }
    }

    // Pitch bends
    if (track.pitchBends) {
      for (const pb of track.pitchBends) {
        const tick = beatToTick(pb.beat, TPB);
        tb.addPitchBend(tick, track.midiChannel, pb.value);
      }
    }

    // Notes
    for (const note of track.notes) {
      const startTick = beatToTick(note.beat, TPB);
      const durTick = beatToTick(note.duration, TPB);
      tb.addNote(startTick, track.midiChannel, note.midiNote, note.velocity, Math.max(1, durTick));
      totalNotes++;
    }

    // End of track
    tb.addEndOfTrack(totalTicks);

    allTracks.push(tb);
  }

  // Put meta track last — FL Studio reads tracks starting from index 0
  // for musical content and may stop if the first track is meta-only
  allTracks.push(metaTrack);

  // Assemble
  const writer = new MidiWriter(TPB);
  for (const t of allTracks) {
    writer.addTrack(t);
  }

  return {
    midiBuffer: writer.build(),
    trackCount: tracks.length,
    totalNotes,
  };
}

/** Generate a user-friendly filename */
export function generateFileName(plan: CompositionPlan): string {
  const { meta } = plan;
  const styleName = meta.subStyle
    .split('-')
    .map(w => w.charAt(0).toUpperCase() + w.slice(1))
    .join('_');
  const key = meta.key.replace(/\s+/g, '_');
  return `${styleName}_${key}_${meta.bpm}bpm.mid`;
}
