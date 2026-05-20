import type { SubStylePreset } from '../../types/composition';
import { getPool, RowDataPacket } from '../connection';

export interface StyleRow extends RowDataPacket {
  id: string;
  name: string;
  parent_style: string;
  description: string;
  bpm_default: number;
  bpm_min: number;
  bpm_max: number;
  recommended_keys: string;
  swing: number;
  time_signature: string;
  harmonic_character: string;
  melodic_character: string;
  bass_character: string;
  drum_character: string;
  common_progressions: string;
  production_notes: string;
  instrument_guidance: string;
  is_active: number;
}

function parseJsonField(v: unknown): any {
  if (typeof v === 'string') return JSON.parse(v);
  return v;
}

function splitTextField(v: string): string[] {
  if (!v || !v.trim()) return [];
  return v.split('\n').filter(Boolean);
}

/** Convert a DB row to the canonical SubStylePreset used by the AI prompt builder */
export function styleRowToPreset(row: StyleRow): SubStylePreset {
  const keys: string[] = parseJsonField(row.recommended_keys) || [];
  const progressions: string[][] = (parseJsonField(row.common_progressions) || []) as string[][];
  const [numerator, denominator] = (row.time_signature || '4/4').split('/').map(Number);

  return {
    id: row.id as any,
    name: row.name,
    parentStyle: row.parent_style as any,
    description: row.description || '',
    bpm: { default: row.bpm_default, range: [row.bpm_min, row.bpm_max] },
    keys,
    timeSignature: { numerator: numerator || 4, denominator: denominator || 4 },
    swing: row.swing,
    harmonicCharacter: splitTextField(row.harmonic_character),
    melodicCharacter: splitTextField(row.melodic_character),
    bassCharacter: splitTextField(row.bass_character),
    drumCharacter: splitTextField(row.drum_character),
    commonProgressions: progressions,
    recommendedInstruments: { chords: [], melody: [], bass: [], pads: [] },
    productionNotes: splitTextField(row.production_notes),
    instrumentGuidance: row.instrument_guidance || '',
    drumPatterns: { kick: '', snare: '', hihat: '', percussion: '' },
  };
}

export async function getAllStyles(): Promise<StyleRow[]> {
  const [rows] = await getPool().query<StyleRow[]>('SELECT * FROM style_presets WHERE is_active = 1');
  return rows;
}

export async function getStyleById(id: string): Promise<StyleRow | null> {
  const [rows] = await getPool().query<StyleRow[]>('SELECT * FROM style_presets WHERE id = ? AND is_active = 1', [id]);
  return rows[0] || null;
}

export async function updateStyle(id: string, data: Partial<StyleRow>): Promise<void> {
  const fields = Object.keys(data).filter(k => k !== 'id');
  if (fields.length === 0) return;
  const setClause = fields.map(f => `${f} = ?`).join(', ');
  const values = fields.map(f => (data as any)[f]);
  await getPool().query(`UPDATE style_presets SET ${setClause} WHERE id = ?`, [...values, id]);
}
