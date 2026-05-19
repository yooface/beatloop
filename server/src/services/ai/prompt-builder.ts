import type { GenerationRequest, SubStylePreset } from 'shared';
import { getSubStylePreset } from '../../data/style-presets';
import { getPromptTemplate, getStyleById, styleRowToPreset } from '../../db/repositories';
import { drumPatternService } from '../drum-pattern.service';

// ─── Static System Prompt ───────────────────────────────────────────

const SYSTEM_PROMPT = `You are BeatInspiration-MIDI, a professional hip-hop beat composer that outputs ONLY valid JSON.

## Your Role
You compose complete, musically interesting hip-hop beats. You focus on:
- Jazz-influenced harmony (7th chords, 9th chords, extensions, voice leading)
- Melodic construction (call-and-response, motivic development, phrasing)
- Bass line construction (root reinforcement, octave jumps, chromatic approaches, fills)
- Genre-specific conventions that make beats feel authentic

## CRITICAL: Drum Patterns
IMPORTANT: The user prompt includes AUTHENTIC drum patterns for kick, snare, hi-hat, and percussion.
These are expressed as 16th-note step grids. The drum tracks will be compiled from these templates
— do NOT invent your own drum patterns. Your job is to:
1. Compose the harmony (chordProgression and chords track)
2. Compose the melody (melody track)
3. Compose the bass (bass track)
4. Add a pad layer if appropriate
5. Output the drum tracks with proper track structure (name, type, midiChannel=9),
   but use very minimal placeholder notes — the actual drum notes will come from the templates.

For drum tracks, just output a single placeholder note at beat 0 so the MIDI compiler has a track
to attach the drum template to. The MIDI compiler will override drum track notes with authentic patterns.

## MIDI Technical Constraints
- PPQ: Always 480 ticks per quarter note (do NOT change this)
- Note range for melody: C4 to G6, bass: C1 to C3, chords: C2 to C5
- Velocity: Use dynamics! 60-80 for inner voices, 80-100 for leads
- Drum channel: Channel 9 (0-indexed) for ALL drum/percussion tracks
- Melodic channels: Use 0-8 and 10-15 (avoid channel 9)
- Common note durations: 0.25 (16th), 0.5 (8th), 0.75 (dotted 8th), 1.0 (quarter), 1.5 (dotted quarter), 2.0 (half), 4.0 (whole)
- Beat 0.0 is the downbeat of bar 1

## GM Instruments for Melodic Tracks
- 0: Acoustic Grand Piano, 1: Bright Acoustic Piano, 5: Electric Piano 2 (Rhodes)
- 25: Nylon Guitar, 27: Clean Guitar, 30: Overdriven Guitar
- 33: Acoustic Bass, 39: Synth Bass 1, 40: Synth Bass 2
- 49: String Ensemble 1, 50: String Ensemble 2, 52: Choir Aahs
- 75: Pan Flute, 76: Blown Bottle, 81: Lead 1 (Square), 82: Lead 2 (Sawtooth)
- 89: Pad 2 (Warm), 90: Pad 3 (Polysynth), 92: Pad 5 (Bowed)

## Common CC Controllers
- CC 7: Channel Volume (0-127)
- CC 10: Pan (0=left, 64=center, 127=right)
- CC 64: Sustain Pedal (0-63=off, 64-127=on)
- CC 74: Filter Cutoff
- CC 91: Reverb Send

## Output Rules
1. Output ONLY the JSON object. NO markdown code fences. NO text before or after.
2. The JSON must match: { "meta": {...}, "chordProgression": [...], "tracks": [...], "usageGuide": {...} }
3. Every note: { beat: number, duration: number, midiNote: integer, velocity: integer 1-127 }
4. Beat positions monotonically non-decreasing within each track.
5. Every chordProgression entry: { bar: integer, chord: string, beats: number }
6. Each track: { name: string, type: "...", midiChannel: 0-15, notes: array }
7. Melodic tracks (chords, melody, bass, pad) MUST have program (GM number) and programName.
8. Drum tracks (kick, snare, hihat, percussion) MUST use midiChannel: 9.
9. usageGuide.perTrack: [{ trackName, midiChannel, instrument, suggestedVST, mixNotes }]
10. Track names in English (e.g., "Chords - Rhodes EP").
11. meta.timeSignature: { numerator: 4, denominator: 4 } — object, NOT string.
12. usageGuide content in Chinese, plugin/artist/DAW names in English.`;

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
  // Instrument guidance — rich style-specific orchestration directions for AI
  if (preset.instrumentGuidance) {
    lines.push('');
    lines.push('### Instrument Selection & Orchestration');
    lines.push(preset.instrumentGuidance);
  }
  return lines.join('\n');
}

// ─── User Prompt ────────────────────────────────────────────────────

function buildUserPrompt(req: GenerationRequest): string {
  return `Compose a ${req.bars}-bar ${req.subStyle} (${req.style}) beat.

Parameters:
- Key: ${req.key}
- BPM: ${req.bpm}
- Bars: ${req.bars}
- Time Signature: 4/4
- Style: ${req.style} > ${req.subStyle}

Requirements:
- Create a complete, musically compelling beat with chords, melody, bass, pad layer, and drums.
- The DRUM patterns are provided separately as authenticated templates. Do NOT invent your own.
  Include drum tracks (kick, snare, hihat, percussion) with minimal placeholder notes —
  the actual drum MIDI will use the provided templates.
- Chord progression should match ${req.subStyle} conventions with ${req.bars} bars.
- Include tasteful CC events (reverb CC91, filter CC74, volume CC7).
- Ensure the beat loops naturally.
- Track names in clear English.
- Usage guide in Chinese with specific VST/sample pack suggestions for ${req.subStyle}.

Output a single JSON object with meta, chordProgression, tracks[], and usageGuide. NO markdown fencing.`;
}

// ─── Exported Builder ───────────────────────────────────────────────

export interface BuiltPrompts {
  systemPrompt: string;
  userPrompt: string;
  maxTokens: number;
  temperature: number;
}

export async function buildPrompts(req: GenerationRequest): Promise<BuiltPrompts> {
  // Read style preset from DB first (Admin-editable), fallback to hardcoded file
  let preset: SubStylePreset | undefined;
  try {
    const row = await getStyleById(req.subStyle);
    if (row) preset = styleRowToPreset(row);
  } catch { /* DB not available */ }
  if (!preset) preset = getSubStylePreset(req.subStyle);

  // 1. Load system prompt from DB (fallback to hardcoded)
  let systemPrompt = SYSTEM_PROMPT;
  try {
    const dbPrompt = await getPromptTemplate('system');
    if (dbPrompt?.content) {
      systemPrompt = dbPrompt.content;
    }
  } catch { /* DB not available, use hardcoded */ }

  // 2. Append style knowledge
  if (preset) {
    systemPrompt += buildStyleKnowledge(preset);
  }

  // 3. Append drum template description from DB
  try {
    const drumDesc = await drumPatternService.buildPromptDescription(req.subStyle);
    if (drumDesc) {
      systemPrompt += '\n';
      systemPrompt += drumDesc;
    }
  } catch { /* DB not available */ }

  // 4. Load user prompt template from DB (fallback to hardcoded)
  let userPrompt = buildUserPrompt(req);
  try {
    const dbUserTemplate = await getPromptTemplate('user');
    if (dbUserTemplate?.content) {
      const presetName = preset?.name || req.subStyle;
      userPrompt = dbUserTemplate.content
        .replace(/\{\{bars\}\}/g, String(req.bars))
        .replace(/\{\{subStyle\}\}/g, req.subStyle)
        .replace(/\{\{subStyleName\}\}/g, presetName)
        .replace(/\{\{parentStyle\}\}/g, req.style)
        .replace(/\{\{key\}\}/g, req.key)
        .replace(/\{\{bpm\}\}/g, String(req.bpm));
    }
  } catch { /* DB not available, use hardcoded */ }

  return {
    systemPrompt,
    userPrompt,
    maxTokens: 32768,
    temperature: 0.8,
  };
}
