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
  is_active: number;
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
