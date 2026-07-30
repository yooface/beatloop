import type { GenerationRequest, GMInstrumentPool, GMInstrumentPoolItem, SubStylePreset } from '../../types/composition';
import { getSubStylePreset } from '../../data/style-presets';
import { getPromptTemplate, getStyleById, styleRowToPreset } from '../../db/repositories';
import { drumPatternService } from '../drum-pattern.service';
import { STYLE_GM_INSTRUMENT_POOLS, STYLE_GM_POOL_ALIASES } from '../../data/style-gm-instrument-pools';
import { config } from '../../config';
import { findCuratedMidiReferences, formatReferencesForPrompt } from '../midi-reference.service';
import { applyCreativeIntentToInstrumentPool, buildCreativeIntentPrompt } from '../creative-intent.service';

// ─── Static System Prompt (fallback when DB prompt_templates is empty) ──

const SYSTEM_PROMPT = `You are BeatInspiration-MIDI, a professional hip-hop beat producer. Output ONLY valid JSON.

## Your Job
Compose a complete hip-hop beat by choosing the right instruments for the requested style first.
Then decide what each instrument does: lead motif, harmonic rhythm, low end, texture, accent,
transition, or drums. Do NOT force every beat into chords + melody + bass + pad + fx.
Some styles may have no explicit chord track, no pad, or no traditional bass instrument.
Drum tracks should include the essential pieces for the style, usually kick, snare/clap, and hihat,
plus optional percussion or full drumKit.

The "Style Knowledge" section below defines the genre-specific character.
Use it as your primary creative guide — NOT generic jazz harmony.

## Drum Tracks (IMPORTANT)
You MUST include these drum tracks in every beat: kick, snare, hihat.
Optionally add: 808, clap, oh, crash, cowbell, tom, ride, rimshot, tambourine, shaker, perc, percussion, drumKit.
Each drum track uses its instrument name as the "type" field, midiChannel: 9, and exactly
ONE placeholder note (the MIDI compiler replaces it with authentic patterns):
  { "beat": 0, "duration": 0.25, "midiNote": <GM note from template>, "velocity": 1 }
Example drum track: { "name": "Kick", "type": "kick", "midiChannel": 9, "notes": [...] }

## Arrangement Arc (IMPORTANT)
Even a short loop needs shape. Build a 3-phase arc across the bars:
- Opening (bars 1-2): Introduce the core instrument or texture. Keep melodic material sparse if needed.
- Development (bars 3 to N-2): Full texture. Melody active, bass locked in, drums full.
- Turnaround (last 2 bars): Pull back slightly — filter sweep, drop one element, or add a fill
  — so the loop feels alive when it repeats. The last bar should resolve naturally.

## MIDI Technical Constraints
- PPQ: 480 (fixed)
- Note ranges: melody C4-G6, bass C1-C3, chords C2-C5
- Velocity: use ordinary placeholder values around 80-95. The backend enforces a unified 72-104 output window, so never copy extreme velocity values from references.
- Drum channel: 9 for ALL drum/percussion. Melodic channels: 0-8 and 10-15
- Common durations: 0.25(16th), 0.5(8th), 0.75(dotted 8th), 1.0(quarter), 1.5(dotted quarter), 2.0(half), 4.0(whole)
- Beat 0.0 = bar 1 downbeat

## GM Instruments Reference (128-program palette — pick based on style character)

Piano/Keys: 0(Acoustic Grand), 1(Bright Acoustic), 2(Electric Grand), 3(Honky-Tonk),
  4(Electric Piano 1/Wurlitzer), 5(Electric Piano 2/Rhodes), 6(Harpsichord), 7(Clavinet),
  8(Celesta), 11(Music Box/Vibraphone)

Chromatic Percussion: 9(Glockenspiel), 10(Music Box), 12(Marimba), 13(Xylophone),
  14(Tubular Bells), 15(Dulcimer)

Organ: 16(Hammond/Drawbar), 17(Percussive Organ), 18(Rock Organ), 19(Church Organ),
  20(Reed Organ), 21(Accordion), 23(Tango Accordion)

Guitar: 24(Nylon Acoustic), 25(Steel Acoustic), 26(Jazz Electric), 27(Clean Electric),
  28(Muted Electric), 29(Overdrive), 30(Distortion), 31(Harmonics)

Bass: 32(Acoustic Bass), 33(Finger Bass), 34(Pick Bass), 35(Fretless),
  36(Slap Bass 1), 37(Slap Bass 2), 38(Synth Bass 1), 39(Synth Bass 2),
  40(808-style Sub Bass)

Strings/Orchestral: 48(String Ensemble 1), 49(String Ensemble 2), 50(Synth Strings 1),
  51(Synth Strings 2), 52(Choir Aahs), 53(Voice Oohs), 54(Synth Voice),
  55(Orchestra Hit), 56(Trumpet), 57(Trombone), 58(Tuba), 61(French Horn),
  65(Soprano Sax), 66(Alto Sax), 67(Tenor Sax), 71(Clarinet), 73(Flute),
  75(Pan Flute/Shakuhachi), 76(Blown Bottle)

Synth Lead: 80(Lead 1 Square), 81(Lead 2 Sawtooth), 82(Lead 3 Calliope),
  83(Lead 4 Chiff), 84(Lead 5 Charang), 85(Lead 6 Voice), 87(Lead 8 Bass+Lead)

Synth Pad: 88(Pad 1 New Age), 89(Pad 2 Warm), 90(Pad 3 Polysynth),
  91(Pad 4 Choir), 92(Pad 5 Bowed/Glass), 94(Pad 7 Halo), 95(Pad 8 Sweep)

Synth FX: 96(FX 1 Rain), 97(FX 2 Soundtrack), 98(FX 3 Crystal),
  99(FX 4 Atmosphere), 100(FX 5 Brightness)

Ethnic/World: 104(Sitar), 105(Banjo), 106(Shamisen), 107(Koto),
  108(Kalimba), 111(Fiddle), 115(Steel Drums), 116(Woodblock)

Percussive: 8(Clav), 112(Tinkle Bell), 113(Agogo), 114(Taiko Drum),
  117(Melodic Tom), 118(Synth Drum), 119(Reverse Cymbal)

IMPORTANT: Choose program numbers based on the Style Knowledge's character, not a fixed set.
Cloud Rap → favor airy pads(89/90/99), soft keys(5), flute(75), atmospheric FX
Dark Trap → favor saw leads(81), deep bass(38/39), dark pads(91/92)
Boom Bap → favor electric piano(4/5), acoustic bass(32/33), brass(56/57), strings(48/49)
Let the instrument_guidance in Style Knowledge override this reference when present.

## CC Controllers
CC7: Volume | CC10: Pan(0=L,64=C,127=R) | CC64: Sustain(≥64=on)
CC74: Filter Cutoff — automate for sweeps, build-ups, and texture shifts
CC91: Reverb Send — match the style: ambient/cloudy styles 80-100, tight/aggressive 30-50, classic boom-bap 40-60

## Output Rules
1. Output ONLY JSON. No markdown fences, no text.
2. Preferred structure: { "meta":{...}, "chordProgression":[...], "tracksDsl":[...], "usageGuide":{...} }
3. tracksDsl is the music-writing format. Each entry has track metadata and a compact "dsl" string array.
4. DSL line format: "bar.beat:degree@octave:duration:velocity:role"
   Example: "2.2.50:b7@5:0.438:104:hook"
   bar is 1-based. beat is 0.00-3.99 inside the bar. degree is relative to the requested key: 1, b2, 2, b3, 3, 4, #4/b5, 5, b6, 6, b7, 7.
   duration is in beats. role can be low_harmony, harmony, resolve, arp, hook, topline, landing, bass, texture, fx.
5. Beats must be musically ordered inside each track, but simultaneous stacked notes are allowed and encouraged for chords.
6. chordProgression: [{ "bar": integer, "chord": string, "beats": number }]
7. Track "type" MUST be one of: chords, melody, counterMelody, bass, pad, fx,
   kick, 808, snare, clap, hihat, oh, crash, cowbell, tom, ride, rimshot, tambourine, shaker, perc, percussion, drumKit, riser, oneShot.
8. Melodic tracks MUST have a SPECIFIC instrument: "program" (GM number) + "programName"
   MUST match an instrument from the "Instrument Selection & Orchestration" section.
   Example: { "program": 5, "programName": "Rhodes" } or { "program": 75, "programName": "Pan Flute" }.
   Do NOT use vague names like "Synth" — use the exact names from the guidance.
   Drum tracks use midiChannel=9, no program/programName.
9. Track "name" in English and instrument-first: "Rhodes - Sparse Stabs", "Pan Flute - Floating Motif", "Kick", "Snare"
10. meta: { "bpm":N, "key":"...", "timeSignature":{"numerator":4,"denominator":4},
   "style":"...", "subStyle":"...", "bars":N, "ppq":480 }
11. usageGuide.perTrack: [{ "trackName":"...", "midiChannel":N, "instrument":"...",
    "suggestedVST":"...", "mixNotes":"..." }] — Chinese content, English plugin/DAW names
12. usageGuide.overallNotes: string with overall production advice in Simplified Chinese (简体中文), preferably 4-8 concise bullet-like sentences.
13. usageGuide.perTrack mixNotes and all other user-visible Chinese text MUST use Simplified Chinese (简体中文), not Traditional Chinese.
14. Close ALL brackets. The JSON must be COMPLETE.

tracks with type kick/snare/hihat/clap/oh/percussion/drumKit may use an empty dsl array or one placeholder line; backend drum templates replace them.
Do NOT output verbose per-note JSON for pitched tracks unless explicitly asked. Use tracksDsl.dsl for pitched note content.`;

const INSTRUMENT_FIRST_APPENDIX = `

## Instrument-First Override
Think like a hip-hop producer, not a pianist.

Choose instruments first, then assign each instrument a musical role.
A beat is NOT a fixed checklist of chords, melody, bass, pad, and FX.
If any earlier instruction asks for a fixed checklist, use this section as the higher-priority creative rule.

For the requested style, select only the instruments that serve the vibe.
Do not add chords, pads, bass, or FX just to fill a template.
Some styles may have no explicit chord track.
Some styles may use 808/sub as the bass role instead of a traditional bass instrument.
Some styles may need only one strong melodic instrument plus drums and low end.

Every non-drum track should include:
- "kind": "melodic", "fx", or "oneShot"
- "instrument": { "name": "...", "family": "...", "program": N, "programName": "..." }
- "role": lead, chords, counter, bass, texture, rhythm, accent, or transition
- "importance": primary, support, texture, or optional
- "density": verySparse, sparse, medium, or dense
- "behavior": short text describing phrasing, repetition, rests, or movement

The old "type" field is still required for compatibility, but it is NOT the main creative idea.
Use instrument-first track names such as "Flute - Floating Motif",
"Warm Pad - Cloud Bed", "808 Sub - Low End", "Rhodes - Sparse Stabs".

AI still writes note events. Do not output only abstract labels.
The notes must reflect the selected instrument, role, density, and behavior.

Use loop-native beatmaking, not cinematic arrangement.
Prioritize repetition, rests, density changes, register shifts, muting, and subtle mutations.
Use motif-based writing: roughly 70% repetition and 30% variation.
Avoid rewriting completely new melodic phrases every bar.
Leave silence. Do not over-compose.

chordProgression may be empty for styles with no explicit chords, or may describe a harmonic center.`;

const FULL_BEAT_REFERENCE_APPENDIX = `

## Reference-Based Full Beat Writing
When Reference MIDI Examples are provided, treat them as the musical center of the full beat.
They often contain chord-melody, arpeggios, toplines, or integrated loops rather than isolated melodies.

Use them this way:
- Infer the loop layout: single-line hook, arp with topline, or integrated chord-melody.
- Create a NEW main melodic/harmonic idea inspired by the references; do not copy exact notes.
- Expand that idea into a complete beat loop with drums, 808/sub bass, optional support harmony, counters, pads, texture, and transitions.
- Keep 808/sub roots compatible with the chord center and landing notes.
- Keep counterMelody sparse and responsive. It should answer the main loop, not fight it.
- If the reference has stacked notes or arpeggios, preserve that texture in chords/melody/counter tracks instead of reducing everything to a sparse bell melody.
- Drum tracks still use placeholder notes because backend drum templates replace them.
- The final output is JSON, but the musical note content should be written as compact NoteDSL inside tracksDsl.dsl, not verbose per-note JSON.`;

const BEAT_DSL_OUTPUT_APPENDIX = `

## BeatDSL Output Contract (Higher Priority)
Use a lightweight JSON wrapper with high-density DSL note content.

Required top-level shape:
{
  "meta": {
    "bpm": number,
    "key": string,
    "timeSignature": { "numerator": 4, "denominator": 4 },
    "style": string,
    "subStyle": string,
    "bars": number,
    "ppq": 480,
    "swing": number
  },
  "chordProgression": [{ "bar": number, "chord": string, "beats": number }],
  "tracksDsl": [
    {
      "name": "Rhodes - Syncopated Chords",
      "type": "chords",
      "kind": "melodic",
      "role": "chords",
      "importance": "primary",
      "density": "medium",
      "behavior": "short syncopated chord chops with delayed upper voices",
      "midiChannel": 0,
      "program": 5,
      "programName": "Electric Piano 2",
      "instrument": { "name": "Rhodes", "family": "keys", "program": 5, "programName": "Electric Piano 2" },
      "dsl": [
        "1.0.00:1@3:1.50:86:low_harmony",
        "1.0.00:b3@3:1.50:84:low_harmony",
        "1.0.50:5@4:1.00:90:harmony",
        "1.2.50:b7@4:0.75:82:harmony"
      ]
    }
  ],
  "usageGuide": { "perTrack": [...], "overallNotes": "..." }
}

DSL is the standard music language for generated notes.
Do not write pitched tracks as verbose {"beat","duration","midiNote","velocity"} arrays.
The backend will parse DSL into exact MIDI notes.

Important musical rule:
Avoid one-chord-per-bar block writing unless the style truly needs it.
For chord, pad, Rhodes, guitar, bell, and chord-melody tracks, use real harmonic rhythm:
- offbeat stabs such as beat 1.00, 1.50, 2.50, or 3.00
- delayed upper voices, anticipations, suspensions, and notes that overlap across bar lines
- short chord chops mixed with longer low_harmony anchors
- rests and gaps, not constant full-bar pads
- stacked notes at the same bar.beat for voicings, plus slight delayed entries like 2.1.01 or 2.1.05 when useful

Reference NoteDSL should be imitated at the level of rhythm placement, voicing behavior, note density, role balance, and loop repetition.
Do not reduce reference chord-melody or arp logic into one chord label per bar.`;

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
  lines.push('### Drum Character');
  for (const d of preset.drumCharacter) lines.push(`- ${d}`);
  lines.push('');
  lines.push('### Common Chord Progressions');
  for (const prog of preset.commonProgressions.slice(0, 4)) {
    const chords = Array.isArray(prog)
      ? prog
      : String(prog).split(/\s*(?:-|→|>|,)\s*/).filter(Boolean);
    lines.push(`- ${chords.join(' → ')}`);
  }
  lines.push('');
  lines.push('### Production Notes');
  for (const p of preset.productionNotes) lines.push(`- ${p}`);

  // Instrument guidance — rich style-specific orchestration (from DB)
  if (preset.instrumentGuidance) {
    lines.push('');
    lines.push('### Instrument Selection & Orchestration');
    lines.push(preset.instrumentGuidance);
  }
  return lines.join('\n');
}

function resolveInstrumentPool(req: GenerationRequest, preset?: SubStylePreset): GMInstrumentPool | undefined {
  if (preset?.gmInstrumentPool) return preset.gmInstrumentPool;
  const direct = STYLE_GM_INSTRUMENT_POOLS[req.subStyle] || STYLE_GM_INSTRUMENT_POOLS[req.style];
  if (direct) return direct;
  const alias = STYLE_GM_POOL_ALIASES[req.subStyle] || STYLE_GM_POOL_ALIASES[req.style];
  return alias ? STYLE_GM_INSTRUMENT_POOLS[alias] : undefined;
}

function formatPoolItems(label: string, items?: GMInstrumentPoolItem[]): string {
  const enabled = (items || [])
    .filter(item => item.enabled !== false)
    .sort((a, b) => (b.weight || 0) - (a.weight || 0))
    .slice(0, 12);
  if (enabled.length === 0) return `${label}: none`;
  return [
    `${label}:`,
    ...enabled.map(item => `- program ${item.program} "${item.programName}" family=${item.family} weight=${item.weight} hint=${item.hint}`),
  ].join('\n');
}

function buildFullBeatInstrumentContext(pool?: GMInstrumentPool): string {
  if (!pool) return '';
  return [
    '\n## Beat Inspiration Instrument Pool',
    'Use this style-managed GM pool as the main source for melodic, harmonic, bass, and texture instruments.',
    'Choose a small coherent set. Do not use the same bell/music-box color for every beat.',
    formatPoolItems('Primary melodic/chord-loop candidates', pool.primary),
    formatPoolItems('Harmony/support candidates', pool.harmony),
    formatPoolItems('Texture/color candidates', pool.texture),
  ].join('\n');
}

async function buildFullBeatReferenceContext(req: GenerationRequest): Promise<string> {
  if (!config.useMelodyDslReferences) {
    console.log('[References] Full beat reference injection is disabled by configuration.');
    return '';
  }
  try {
    const refs = await findCuratedMidiReferences({
      styleId: req.style,
      subStyleId: req.subStyle,
      bpm: req.bpm,
      bars: req.bars,
      limit: 4,
    });
    if (refs.length === 0) {
      console.log(`[References] No eligible full beat references for ${req.style}/${req.subStyle}.`);
      return '';
    }
    console.log(`[References] Injecting ${refs.length} full beat reference(s) for ${req.style}/${req.subStyle}.`);
    return [
      '\n## Reference MIDI Examples',
      'These references are melodic/harmonic seeds for the complete beat. They may be single-line hooks, arpeggiated chord loops, or integrated chord-melody loops.',
      'Study their Pattern Cards and Note DSL, then create a new full beat loop. Do not copy them exactly.',
      'Use the references to shape the main musical loop, chord center, density, rhythm placement, rests, motif repetition, landing notes, and register.',
      'Then arrange compatible drums, 808/sub bass, counter layers, pads, FX, and transitions around that musical loop.',
      'If references contain stacked notes or arpeggios, preserve that chord-melody/arp logic in one or two musical tracks instead of flattening everything into a single sparse bell line.',
      '',
      formatReferencesForPrompt(refs),
    ].join('\n');
  } catch (error) {
    console.warn('[References] Failed to load full beat references:', error instanceof Error ? error.message : String(error));
    return '';
  }
}

// ─── User Prompt ────────────────────────────────────────────────────

function buildUserPrompt(req: GenerationRequest): string {
  return `Compose a ${req.bars}-bar ${req.subStyle} (${req.style}) beat.
Key: ${req.key}  BPM: ${req.bpm}  Time: 4/4

Follow the Style Knowledge above for harmonic, melodic, bass, and drum character.
Follow the Arrangement Arc (opening → development → turnaround).
Use CC74 (filter) and CC91 (reverb) to add movement and texture.

Output JSON only. No markdown.`;
}

function buildInstrumentFirstUserPrompt(req: GenerationRequest): string {
  return `Create a ${req.bars}-bar ${req.subStyle} (${req.style}) beat.
Key: ${req.key}  BPM: ${req.bpm}  Time: 4/4

First choose a small set of instruments that fit this style.
For each instrument track, define its role and write notes that match that role.
If Reference MIDI Examples are provided, build the beat around a new melodic/harmonic loop inspired by those references.
Use the reference loop as the musical center, then add compatible drums, 808/sub bass, support harmony, counter lines, texture, and FX.
Use loop-native variation: repetition, rests, density changes, register shifts, and subtle mutations.
Do not force a chord track, pad, bass, or FX unless this beat needs it.
Make all pitched tracks harmonically coherent with the same key/chord center. Avoid clashing bass roots against the melody/harmony.
Keep enough space for drums and vocals; do not overcrowd all registers.
Use CC74 (filter) and CC91 (reverb) to add movement and texture.
Write usageGuide.mixNotes and usageGuide.overallNotes in Simplified Chinese (简体中文), not Traditional Chinese.

Output JSON only. No markdown.`;
}

// ─── Exported Builder ───────────────────────────────────────────────

export interface BuiltPrompts {
  systemPrompt: string;
  userPrompt: string;
  maxTokens: number;
  temperature: number;
}

export async function buildPrompts(req: GenerationRequest): Promise<BuiltPrompts> {
  // 优先读取本地素材库中的风格预设，再回退到内置文件。
  let preset: SubStylePreset | undefined;
  try {
    const row = await getStyleById(req.subStyle);
    if (row) preset = styleRowToPreset(row);
  } catch { /* DB not available */ }
  if (!preset) preset = getSubStylePreset(req.subStyle);
  const baseInstrumentPool = resolveInstrumentPool(req, preset);
  const instrumentPool = baseInstrumentPool
    ? applyCreativeIntentToInstrumentPool(baseInstrumentPool, req.creativeIntent)
    : undefined;

  // 1. Load system prompt from DB (fallback to hardcoded)
  let systemPrompt = SYSTEM_PROMPT;
  try {
    const dbPrompt = await getPromptTemplate('system');
    if (dbPrompt?.content) {
      systemPrompt = dbPrompt.content;
    }
  } catch { /* DB not available, use hardcoded */ }

  // 即使使用本地素材库中的 Prompt，也保持乐器优先的生成逻辑。
  // override the fallback system prompt.
  systemPrompt += INSTRUMENT_FIRST_APPENDIX;
  systemPrompt += FULL_BEAT_REFERENCE_APPENDIX;
  systemPrompt += BEAT_DSL_OUTPUT_APPENDIX;

  // 2. Append style knowledge
  if (preset) {
    systemPrompt += buildStyleKnowledge(preset);
  }

  const instrumentContext = buildFullBeatInstrumentContext(instrumentPool);
  if (instrumentContext) {
    systemPrompt += instrumentContext;
  }

  // 3. Append drum template description from DB
  try {
    const drumDesc = await drumPatternService.buildPromptDescription(req.subStyle);
    if (drumDesc) {
      systemPrompt += '\n';
      systemPrompt += drumDesc;
    }
  } catch { /* DB not available */ }

  try {
    const referenceContext = await buildFullBeatReferenceContext(req);
    if (referenceContext) {
      systemPrompt += referenceContext;
    }
  } catch { /* reference DB not available */ }

  // 4. Load user prompt template from DB (fallback to hardcoded)
  let userPrompt = buildInstrumentFirstUserPrompt(req);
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

  userPrompt += `\n\nInstrument-first reminder: choose instruments first, then assign each instrument a role. Do not force chords, pad, bass, or FX unless this beat needs them.`;
  userPrompt += `\n\nComplete-beat reminder: the main melody/harmony, bass/808, counters, pads, and drums must feel like one beat loop, not separate sketches. If reference examples are present, use them as the musical seed and expand them into a full coherent beat.`;
  userPrompt += `\n\nBeatDSL output reminder: return JSON with tracksDsl[].dsl for pitched note content. Do not output verbose per-note JSON arrays for pitched tracks. Use syncopated harmonic rhythm, chord chops, delayed voices, overlaps, and rests instead of one full-bar chord per bar.`;
  userPrompt += buildCreativeIntentPrompt(req.creativeIntent);

  return {
    systemPrompt,
    userPrompt,
    maxTokens: 32768,
    temperature: 0.8,
  };
}
