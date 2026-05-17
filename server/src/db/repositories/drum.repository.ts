import { getPool, RowDataPacket } from '../connection';

export interface DrumTemplateRow extends RowDataPacket {
  id: number;
  style_id: string;
  instrument: string;
  midi_note: number;
  bar_length: number;
  grid_division: number;
  steps: string;
  swing: number;
  humanize_amount: number;
  description: string;
  is_active: number;
}

export interface DrumFillRow extends RowDataPacket {
  id: number;
  style_id: string;
  instrument: string;
  midi_note: number;
  trigger_bar: string;
  steps: string;
  description: string;
}

export async function getDrumTemplatesByStyle(styleId: string): Promise<DrumTemplateRow[]> {
  const [rows] = await getPool().query<DrumTemplateRow[]>(
    'SELECT * FROM drum_templates WHERE style_id = ? AND is_active = 1 ORDER BY instrument',
    [styleId],
  );
  return rows;
}

export async function getDrumFillByStyle(styleId: string): Promise<DrumFillRow[]> {
  const [rows] = await getPool().query<DrumFillRow[]>(
    'SELECT * FROM drum_fills WHERE style_id = ?',
    [styleId],
  );
  return rows;
}

export async function updateDrumTemplate(id: number, data: Partial<DrumTemplateRow>): Promise<void> {
  const fields = Object.keys(data).filter(k => k !== 'id');
  if (fields.length === 0) return;
  const setClause = fields.map(f => `${f} = ?`).join(', ');
  const values = fields.map(f => (data as any)[f]);
  await getPool().query(`UPDATE drum_templates SET ${setClause} WHERE id = ?`, [...values, id]);
}
