// MIDI Compiler Service — translates CompositionPlan JSON into MIDI binary
import type { CompositionPlan, CompositionTrack, TrackType } from '../types/composition';
import { TrackBuilder, MidiWriter, beatToTick, isDrumChannel } from '../core';
import { drumPatternService } from './drum-pattern.service';

export interface CompileResult {
  midiBuffer: Buffer;
  trackCount: number;
  totalNotes: number;
}

const TPB = 480;

/** Track types that should use drum templates instead of AI-generated notes */
const DRUM_TRACK_TYPES: Set<TrackType> = new Set([
  'kick', 'snare', 'clap', 'hihat', 'percussion', 'drumKit',
  '808', 'oh', 'crash', 'cowbell', 'tom', 'ride', 'rimshot', 'tambourine', 'shaker', 'perc',
]);

function hasCompiledDrumNotes(track: CompositionTrack): boolean {
  return track.notes.length > 1 || track.notes.some(note => note.velocity > 1);
}

export async function compileCompositionToMidi(plan: CompositionPlan): Promise<CompileResult> {
  const { meta, tracks, chordProgression } = plan;
  const totalTicks = meta.bars * meta.timeSignature.numerator * TPB;

  // Load drum templates from DB — exactly as configured in Admin
  const drumNotes = await drumPatternService.compileAllDrums(meta.subStyle, meta.bars);

  // Conductor track — last position for FL Studio compat
  const metaTrack = new TrackBuilder('Meta');
  metaTrack.addTrackName(0, `Beat Loop - ${meta.subStyle} in ${meta.key} @ ${meta.bpm}bpm`);
  metaTrack.addTempo(0, meta.bpm);
  metaTrack.addTimeSignature(0, meta.timeSignature.numerator, meta.timeSignature.denominator);
  metaTrack.addEndOfTrack(totalTicks);

  const allTracks: TrackBuilder[] = [];
  let totalNotes = 0;

  for (const track of tracks) {
    const tb = new TrackBuilder(track.name);

    tb.addTrackName(0, track.name);
    tb.addTempo(0, meta.bpm);
    tb.addTimeSignature(0, meta.timeSignature.numerator, meta.timeSignature.denominator);

    if (!isDrumChannel(track.midiChannel) && track.program !== undefined) {
      tb.addProgramChange(0, track.midiChannel, track.program);
    }

    // Control changes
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

    // Notes: use drum templates for drum tracks, AI notes for melodic tracks
    const isDrumTrack = DRUM_TRACK_TYPES.has(track.type);
    const notes = isDrumTrack
      ? (hasCompiledDrumNotes(track) ? track.notes : (drumNotes.get(track.type) || []))
      : track.notes;

    for (const note of notes) {
      const startTick = beatToTick(note.beat, TPB);
      // Skip notes at or beyond song end — FL Studio requires EndOfTrack to be the LAST event
      if (startTick >= totalTicks) continue;
      let durTick = beatToTick(note.duration, TPB);
      // Clamp NoteOff to stay within totalTicks
      if (startTick + durTick > totalTicks) durTick = totalTicks - startTick;
      if (durTick < 1) durTick = 1;
      tb.addNote(startTick, track.midiChannel, note.midiNote, note.velocity, durTick);
      totalNotes++;
    }

    tb.addEndOfTrack(totalTicks);
    allTracks.push(tb);
  }

  // Meta track last
  allTracks.push(metaTrack);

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

export function generateFileName(plan: CompositionPlan): string {
  const { meta } = plan;
  const styleName = meta.subStyle
    .split('-')
    .map(w => w.charAt(0).toUpperCase() + w.slice(1))
    .join('_');
  const key = meta.key.replace(/\s+/g, '_');
  return `${styleName}_${key}_${meta.bpm}bpm.mid`;
}
