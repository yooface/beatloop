import { getPool, RowDataPacket } from '../connection';

export interface PromptTemplateRow extends RowDataPacket {
  id: string;
  name: string;
  content: string;
  version: number;
  is_active: number;
}

export interface PromptVersionRow extends RowDataPacket {
  id: number;
  prompt_id: string;
  version: number;
  content: string;
  created_at: string;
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
  const pool = getPool();
  const conn = await pool.getConnection();
  try {
    // Get current version before update
    const [rows] = await conn.query<PromptTemplateRow[]>(
      'SELECT version, content FROM prompt_templates WHERE id = ?',
      [id],
    );
    const currentVersion = rows[0]?.version || 0;
    const newVersion = currentVersion + 1;

    // Save current content as a version snapshot (if different)
    if (rows[0] && rows[0].content !== content) {
      await conn.query(
        'INSERT INTO prompt_versions (prompt_id, version, content) VALUES (?, ?, ?)',
        [id, currentVersion, rows[0].content],
      );
    }

    // Update with new content
    await conn.query(
      'UPDATE prompt_templates SET content = ?, version = ? WHERE id = ?',
      [content, newVersion, id],
    );

    // Also save new content as a version snapshot
    await conn.query(
      'INSERT INTO prompt_versions (prompt_id, version, content) VALUES (?, ?, ?)',
      [id, newVersion, content],
    );
  } finally {
    conn.release();
  }
}

export async function getPromptVersions(promptId: string): Promise<PromptVersionRow[]> {
  const [rows] = await getPool().query<PromptVersionRow[]>(
    'SELECT * FROM prompt_versions WHERE prompt_id = ? ORDER BY version DESC',
    [promptId],
  );
  return rows;
}

export async function activatePromptVersion(promptId: string, version: number): Promise<void> {
  const pool = getPool();
  const conn = await pool.getConnection();
  try {
    const [rows] = await conn.query<PromptVersionRow[]>(
      'SELECT content FROM prompt_versions WHERE prompt_id = ? AND version = ?',
      [promptId, version],
    );
    if (!rows[0]) throw new Error('Version not found');

    await conn.query(
      'UPDATE prompt_templates SET content = ?, version = ? WHERE id = ?',
      [rows[0].content, version, promptId],
    );
  } finally {
    conn.release();
  }
}
