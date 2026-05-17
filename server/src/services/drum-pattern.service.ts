import type { NoteEvent } from 'shared';
import { getDrumTemplatesByStyle, type DrumTemplateRow } from '../db/repositories';

interface DrumStep {
  pos: number;
  vel: number;
  prob?: number;
  ghost?: boolean;
  flam?: boolean;
}

const TPB = 480; // Ticks per beat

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
    aiAdjustments?: { velOffset?: number; probBias?: number; skipBars?: number[] },
  ): Promise<NoteEvent[]> {
    const templates = await getDrumTemplatesByStyle(styleId);
    const template = templates.find(t => t.instrument === instrument);
    if (!template) return [];

    const steps: DrumStep[] = parseSteps(template.steps);
    const notes: NoteEvent[] = [];
    const sixteenthDuration = template.grid_division; // 16th note units
    const beatDuration = sixteenthDuration / 4; // 4 16ths per beat

    for (let bar = 0; bar < bars; bar++) {
      // Skip bars if AI requested (for variation/fills)
      if (aiAdjustments?.skipBars?.includes(bar)) continue;

      const barOffset = bar * 4; // 4 beats per bar

      for (const step of steps) {
        // Probability check
        const prob = step.prob ?? 1.0;
        const probBias = aiAdjustments?.probBias ?? 0;
        if (Math.random() > Math.min(1, prob + probBias)) continue;

        // Calculate beat position
        const beat = barOffset + (step.pos / 4);
        const duration = beatDuration;

        // Velocity with AI adjustment and ghost note handling
        let vel = step.vel;
        if (step.ghost) {
          vel = Math.min(vel || 25, 40); // Ghost notes cap at low velocity
        }
        vel = Math.max(1, Math.min(127, vel + (aiAdjustments?.velOffset ?? 0)));

        // Humanize timing: ±2 ticks random, clamp to never go negative
        const humanizeTicks = template.humanize_amount
          ? Math.round((Math.random() - 0.5) * template.humanize_amount * TPB)
          : 0;

        notes.push({
          beat: Math.max(0, beat + humanizeTicks / TPB),
          duration,
          midiNote: template.midi_note,
          velocity: vel,
        });

        // Handle flam (double hit)
        if (step.flam) {
          notes.push({
            beat: beat + humanizeTicks / TPB + (4 / TPB), // 4 ticks later (~8ms)
            duration: duration * 0.5,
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
