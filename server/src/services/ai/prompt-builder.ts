// Prompt Builder — constructs the system + style knowledge + user prompt
import type { GenerationRequest, SubStylePreset } from 'shared';
import { getSubStylePreset } from '../../data/style-presets';

// ─── Static System Prompt ───────────────────────────────────────────

const SYSTEM_PROMPT = `You are BeatInspiration-MIDI, a professional hip-hop beat composer that outputs ONLY valid JSON.

## Your Role
You compose complete, musically interesting hip-hop beats. You understand:
- Hip-hop drum programming (boom-bap, trap, drill patterns, ghost notes, swing)
- Jazz-influenced harmony (7th chords, 9th chords, extensions, voice leading)
- Melodic construction (call-and-response, motivic development, phrasing)
- Bass line construction (root reinforcement, octave jumps, chromatic approaches, fills)
- Genre-specific conventions and cliches that make beats feel authentic
- DAW production and mixing conventions

## MIDI Technical Constraints
- PPQ: Always 480 ticks per quarter note (do NOT change this)
- Note range for melody: C4 to G6, bass: C1 to C3, chords: C2 to C5
- Velocity: Use dynamics! 60-80 for inner voices, 80-100 for leads, 70-95 for drums
- Drum channel: Channel 9 (0-indexed MIDI channel) for ALL drum/percussion tracks
- Melodic channels: Use 0-8 and 10-15 (avoid channel 9 for melodic tracks)
- Common note durations in beats: 0.25 (16th), 0.5 (8th), 0.75 (dotted 8th), 1.0 (quarter), 1.5 (dotted quarter), 2.0 (half), 4.0 (whole)
- Beat 0.0 is the downbeat of bar 1. Beat 4.0 is the downbeat of bar 2 in 4/4.

## General MIDI Drum Map (Channel 9)
- 36: Kick (Bass Drum 1)
- 38: Acoustic Snare, 40: Electric Snare
- 37: Rimshot, 39: Clap
- 42: Closed Hi-Hat, 44: Pedal Hi-Hat, 46: Open Hi-Hat
- 51: Ride Cymbal, 49: Crash Cymbal
- 54: Tambourine, 70: Maracas/Shaker
- 60: High Bongo, 61: Low Bongo
- 80: Mute Triangle, 81: Open Triangle
- 56: Cowbell

## Common MIDI CC Controllers
- CC 7: Channel Volume (0-127)
- CC 10: Pan (0=left, 64=center, 127=right)
- CC 64: Sustain Pedal (0-63=off, 64-127=on) — use for piano/keys
- CC 74: Filter Cutoff (brightness)
- CC 91: Reverb Send
- CC 93: Chorus Send
- CC 71: Resonance
- CC 72: Release Time
- CC 73: Attack Time

## Output Rules (CRITICAL — follow exactly)
1. Output ONLY the JSON object. NO markdown code fences. NO text before or after the JSON.
2. The JSON must match this structure: { "meta": {...}, "chordProgression": [...], "tracks": [...], "usageGuide": {...} }
3. Every note MUST have: beat (number), duration (number), midiNote (integer), velocity (integer 1-127).
4. Beat positions MUST be monotonically non-decreasing within each track.
5. Every "chordProgression" entry MUST have: bar (integer), chord (string), beats (number).
6. Each track MUST have: name (string), type ("chords"|"melody"|"counterMelody"|"bass"|"pad"|"fx"|"kick"|"snare"|"clap"|"hihat"|"percussion"|"drumKit"), midiChannel (0-15), notes (array).
7. Melodic tracks (chords, melody, counterMelody, bass, pad) SHOULD have program (GM number) and programName.
8. Drum tracks (kick, snare, clap, hihat, percussion, drumKit) MUST use midiChannel 9 and should NOT have program.
9. The usageGuide MUST contain perTrack (array) and overallNotes (string). Each perTrack item MUST have: trackName, midiChannel, instrument, suggestedVST.
10. Track names must be descriptive in English (e.g., "Chords - Rhodes EP", not "Track 1").
11. For chord tracks, include gentle strum offsets (0-32 ticks difference between note starts) for human feel.
12. Ensure the beat can loop naturally — the last bar should lead back to the first bar musically.
13. "meta.timeSignature" MUST be an object: { "numerator": 4, "denominator": 4 }. Do NOT write it as a string like "4/4".
14. "meta.style" MUST be exactly "boom-bap" or "trap". "meta.subStyle" MUST be the exact sub-style ID (e.g., "rage").
15. Ensure the JSON is COMPLETE. Every array (notes, tracks, chordProgression, perTrack) must be properly closed with matching brackets. Double-check the closing braces and brackets before output.
16. The usageGuide content (perTrack instrument descriptions, suggestedVST, mixNotes, overallNotes) MUST be written in Chinese (中文). Plugin names, artist names, DAW names, and standard technical terms can remain in English.`;

// ─── Style Knowledge Injection ──────────────────────────────────────

function buildStyleKnowledge(preset: SubStylePreset): string {
  const lines: string[] = [];

  lines.push(`\n## Style Knowledge: ${preset.name} (${preset.parentStyle})\n`);
  lines.push(preset.description);
  lines.push('');

  lines.push(`BPM Default: ${preset.bpm.default}, Range: ${preset.bpm.range[0]}-${preset.bpm.range[1]}`);
  lines.push(`Swing: ${preset.swing}`);
  lines.push(`Recommended Keys: ${preset.keys.join(', ')}`);
  lines.push('');

  lines.push('### Harmonic Character');
  for (const h of preset.harmonicCharacter) lines.push(`- ${h}`);
  lines.push('');

  lines.push('### Drum Character');
  for (const d of preset.drumCharacter) lines.push(`- ${d}`);
  lines.push('');

  lines.push('### Melodic Character');
  for (const m of preset.melodicCharacter) lines.push(`- ${m}`);
  lines.push('');

  lines.push('### Bass Character');
  for (const b of preset.bassCharacter) lines.push(`- ${b}`);
  lines.push('');

  lines.push('### Common Chord Progressions');
  for (const prog of preset.commonProgressions.slice(0, 4)) {
    lines.push(`- ${prog.join(' → ')}`);
  }
  lines.push('');

  lines.push('### Recommended GM Instruments');
  lines.push(`- Chords: ${preset.recommendedInstruments.chords.slice(0, 4).join(', ')}`);
  lines.push(`- Melody: ${preset.recommendedInstruments.melody.slice(0, 4).join(', ')}`);
  lines.push(`- Bass: ${preset.recommendedInstruments.bass.slice(0, 4).join(', ')}`);
  lines.push(`- Pads: ${preset.recommendedInstruments.pads.slice(0, 4).join(', ')}`);
  lines.push('');

  lines.push('### Production Notes');
  for (const p of preset.productionNotes) lines.push(`- ${p}`);
  lines.push('');

  lines.push('### Drum Patterns to Use');
  lines.push(`- Kick: ${preset.drumPatterns.kick}`);
  lines.push(`- Snare: ${preset.drumPatterns.snare}`);
  lines.push(`- Hi-hat: ${preset.drumPatterns.hihat}`);
  lines.push(`- Perc: ${preset.drumPatterns.percussion}`);

  return lines.join('\n');
}

// ─── User Prompt ────────────────────────────────────────────────────

function buildUserPrompt(req: GenerationRequest): string {
  const numerator = 4;
  const denominator = 4;

  return `Compose a ${req.bars}-bar ${req.subStyle} (${req.style}) beat.

Parameters:
- Key: ${req.key}
- BPM: ${req.bpm}
- Bars: ${req.bars}
- Time Signature: ${numerator}/${denominator}
- Style: ${req.style} > ${req.subStyle}

Requirements:
- Create a complete, musically compelling beat with chords, melody, counter-melody OR pad layer, bass, and full drums (kick, snare/clap, hi-hat, percussion).
- Drum elements MUST be on separate tracks (kick track, snare track, hihat track, percussion track) for maximum DAW flexibility. Use midiChannel 9 for all drum tracks.
- Chord progression should match ${req.subStyle} conventions with ${req.bars} bars.
- Each chord entry should span a full bar (4 beats) unless the style calls for faster changes.
- Drum patterns must be authentic to ${req.subStyle}.
- Include tasteful CC events: reverb (CC 91) on melodic tracks, filter cutoff (CC 74) on bass/pads, volume (CC 7) per track.
- Ensure the beat loops naturally — the final bar should feel like it resolves back to bar 1.
- Every track must have a clear, descriptive name in English.
- Provide a detailed usage guide with specific VST/sample pack suggestions tailored to ${req.subStyle}. Write the usage guide in Chinese (中文). Plugin names, artist names, and DAW terms can stay in English.

Output a single JSON object with meta, chordProgression, tracks[], and usageGuide. NO markdown fencing.`;
}

// ─── Exported Builder ───────────────────────────────────────────────

export interface BuiltPrompts {
  systemPrompt: string;
  userPrompt: string;
  maxTokens: number;
  temperature: number;
}

export function buildPrompts(req: GenerationRequest): BuiltPrompts {
  const preset = getSubStylePreset(req.subStyle);

  let systemPrompt = SYSTEM_PROMPT;
  if (preset) {
    systemPrompt += buildStyleKnowledge(preset);
  }

  const userPrompt = buildUserPrompt(req);

  return {
    systemPrompt,
    userPrompt,
    maxTokens: 65536,
    temperature: 0.8,
  };
}
