import type { NoteEvent } from '../types/composition';
import { getDrumTemplatesByStyle, type DrumTemplateRow } from '../db/repositories';
import { buildDrumMidiKitPromptDescription, compileDrumMidiKit } from './drum-midi-kit.service';

interface DrumStep {
  pos: number;
  vel: number;
  prob?: number;
  ghost?: boolean;
  flam?: boolean;
}

const TPB = 480;

/** MySQL JSON columns are auto-parsed by mysql2; handle both string and object */
function parseSteps(raw: any): DrumStep[] {
  if (typeof raw === 'string') return JSON.parse(raw);
  if (Array.isArray(raw)) return raw;
  return [];
}

/**
 * DrumPatternService — reads drum templates from DB and compiles them
 * into MIDI NoteEvent[] with humanization. AI can further micro-adjust.
 */
export class DrumPatternService {
  /**
   * Get all drum note events for a given style and instrument.
   * Loops the pattern across the specified number of bars.
   */
  async compilePattern(
    styleId: string,
    instrument: string,
    bars: number,
  ): Promise<NoteEvent[]> {
    const templates = await getDrumTemplatesByStyle(styleId);
    const template = templates.find(t => t.instrument === instrument);
    if (!template) return [];

    const steps: DrumStep[] = parseSteps(template.steps);
    const notes: NoteEvent[] = [];
    const beatDuration = 4 / template.grid_division;

    // Determine pattern length in bars (steps may span multiple bars)
    const maxPos = steps.reduce((max, s) => Math.max(max, s.pos), 0);
    const patternBars = Math.max(1, Math.ceil((maxPos + 1) / template.grid_division));

    for (let bar = 0; bar < bars; bar++) {
      const barOffset = bar * 4;
      const patternBar = bar % patternBars;

      for (const step of steps) {
        if (step.vel <= 0 && !step.ghost) continue;

        // Only include steps belonging to the current pattern bar
        const stepBar = Math.floor(step.pos / template.grid_division);
        if (stepBar !== patternBar) continue;

        const posInBar = step.pos % template.grid_division;
        const beat = barOffset + (posInBar / 4);

        let vel = step.vel;
        if (step.ghost) vel = Math.min(vel || 25, 40);
        vel = Math.max(1, Math.min(127, vel));

        notes.push({
          beat,
          duration: beatDuration,
          midiNote: template.midi_note,
          velocity: vel,
        });

        if (step.flam) {
          notes.push({
            beat: beat + (4 / TPB),
            duration: beatDuration * 0.5,
            midiNote: template.midi_note,
            velocity: Math.max(1, vel - 20),
          });
        }
      }
    }

    return notes;
  }

  /**
   * Compile all drum tracks for a style into a flat map of instrument→notes.
   */
  async compileAllDrums(
    styleId: string,
    bars: number,
  ): Promise<Map<string, NoteEvent[]>> {
    const midiKitNotes = await compileDrumMidiKit(styleId, bars);
    if (midiKitNotes && midiKitNotes.size > 0) return midiKitNotes;

    const templates = await getDrumTemplatesByStyle(styleId);
    const result = new Map<string, NoteEvent[]>();

    const instruments = [...new Set(templates.map(t => t.instrument))];
    for (const inst of instruments) {
      const notes = await this.compilePattern(styleId, inst, bars);
      result.set(inst, notes);
    }

    return result;
  }

  /**
   * Convert drum templates to a structured JSON description for AI prompt injection.
   */
  async buildPromptDescription(styleId: string): Promise<string> {
    const midiKitDescription = await buildDrumMidiKitPromptDescription(styleId);
    if (midiKitDescription) return midiKitDescription;

    const templates = await getDrumTemplatesByStyle(styleId);
    if (templates.length === 0) return '';

    const lines: string[] = ['## Drum Pattern Templates (16th-note grid per bar)'];
    lines.push('');
    lines.push('Below are the AUTHENTIC drum patterns for this style. Use THESE patterns, ');
    lines.push('not your own invented patterns. You may:');
    lines.push('- Adjust velocity ±15 for dynamics');
    lines.push('- Toggle ghost notes (prob < 0.5 → may drop)');
    lines.push('- Insert fills at the last bar of every 4-bar or 8-bar phrase');
    lines.push('- Vary hi-hat velocity across bars for dynamics');
    lines.push('- Do NOT change the core rhythm positions (the "pos" values)');
    lines.push('');

    for (const t of templates) {
      const steps: DrumStep[] = parseSteps(t.steps);
      const grid = this.formatStepGrid(steps);
      lines.push(`### ${t.instrument} (MIDI note ${t.midi_note})`);
      lines.push(`Grid: \`${grid}\``);
      if (t.description) lines.push(`Feel: ${t.description}`);
      if (t.swing > 0) lines.push(`Swing: ${(t.swing * 100).toFixed(0)}%`);
      lines.push('');
    }

    return lines.join('\n');
  }

  /** Format steps as a human-readable grid string */
  private formatStepGrid(steps: DrumStep[]): string {
    const positions = new Array(16).fill('.');
    for (const s of steps) {
      const marker = s.ghost ? 'o' : s.vel > 100 ? 'X' : 'x';
      if (s.prob !== undefined && s.prob < 0.5) {
        positions[s.pos] = marker.toLowerCase();
      } else {
        positions[s.pos] = marker;
      }
    }
    // Group in 4s: |xxxx|xxxx|xxxx|xxxx|
    const groups: string[] = [];
    for (let i = 0; i < 16; i += 4) {
      groups.push(positions.slice(i, i + 4).join(''));
    }
    return groups.join('|');
  }
}

export const drumPatternService = new DrumPatternService();
