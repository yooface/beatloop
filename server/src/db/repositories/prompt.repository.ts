import { getPool, RowDataPacket } from '../connection';

export interface PromptTemplateRow extends RowDataPacket {
  id: string;
  name: string;
  content: string;
  version: number;
  is_active: number;
}

export async function getPromptTemplate(id: string): Promise<PromptTemplateRow | null> {
  const [rows] = await getPool().query<PromptTemplateRow[]>(
    'SELECT * FROM prompt_templates WHERE id = ? AND is_active = 1',
    [id],
  );
  return rows[0] || null;
}

export async function getAllPromptTemplates(): Promise<PromptTemplateRow[]> {
  const [rows] = await getPool().query<PromptTemplateRow[]>('SELECT * FROM prompt_templates WHERE is_active = 1');
  return rows;
}

export async function updatePromptTemplate(id: string, content: string): Promise<void> {
  await getPool().query(
    'UPDATE prompt_templates SET content = ?, version = version + 1 WHERE id = ?',
    [content, id],
  );
}
