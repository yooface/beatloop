import fs from 'fs';
import path from 'path';
import initSqlJs, { type Database, type SqlJsStatic } from 'sql.js';
import { config } from '../config';

/** 保留现有 Repository 所需的行类型接口。 */
export interface RowDataPacket { [column: string]: any }

export interface ResultSetHeader {
  insertId: number;
  affectedRows: number;
  changedRows: number;
}

interface QueryConnection {
  query<T = any>(sql: string, values?: unknown[]): Promise<any>;
  release(): void;
  beginTransaction(): Promise<void>;
  commit(): Promise<void>;
  rollback(): Promise<void>;
}

interface SqlitePool extends QueryConnection {
  getConnection(): Promise<QueryConnection>;
  end(): Promise<void>;
}

let pool: SqlitePool | null = null;
let database: Database | null = null;
let sqlModule: SqlJsStatic | null = null;
let writeQueue: Promise<void> = Promise.resolve();

function normalizeSql(sql: string): string {
  let normalized = sql
    .replace(/INSERT\s+IGNORE\s+INTO/gi, 'INSERT OR IGNORE INTO')
    .replace(/\bRAND\s*\(\s*\)/gi, 'RANDOM()')
    .replace(/\s+ENGINE\s*=\s*InnoDB/gi, '')
    .replace(/\s+DEFAULT\s+CHARSET\s*=\s*\w+/gi, '')
    .replace(/\s+COLLATE\s*=\s*[\w_]+/gi, '')
    .replace(/\s+ROW_FORMAT\s*=\s*\w+/gi, '')
    .replace(/\s+ON\s+UPDATE\s+CURRENT_TIMESTAMP/gi, '')
    .replace(/\bINT\s+AUTO_INCREMENT\s+PRIMARY\s+KEY\b/gi, 'INTEGER PRIMARY KEY AUTOINCREMENT')
    .replace(/\bBIGINT\s+AUTO_INCREMENT\s+PRIMARY\s+KEY\b/gi, 'INTEGER PRIMARY KEY AUTOINCREMENT')
    .replace(/\bENUM\s*\([^)]*\)/gi, 'TEXT')
    .replace(/\b(?:TINYINT|SMALLINT|MEDIUMINT|BIGINT)\s*\(\s*\d+\s*\)/gi, 'INTEGER')
    .replace(/\bINT\s*\(\s*\d+\s*\)/gi, 'INTEGER')
    .replace(/\bDOUBLE\b/gi, 'REAL')
    .replace(/\bMEDIUMTEXT\b/gi, 'TEXT');

  // MySQL 的 AFTER 只是列顺序提示，SQLite 不支持。
  normalized = normalized.replace(/\s+AFTER\s+[`\w]+/gi, '');
  // SQLite 不允许在 CREATE TABLE 中声明这类 MySQL 索引片段。
  normalized = normalized.replace(/,\s*INDEX\s+[`\w]+\s*\([^)]*\)/gi, '');
  normalized = normalized.replace(/,\s*CONSTRAINT\s+[`\w]+\s+FOREIGN\s+KEY\s*\([^)]*\)\s+REFERENCES\s+[`\w]+\s*\([^)]*\)(?:\s+ON\s+DELETE\s+\w+)?(?:\s+ON\s+UPDATE\s+\w+)?/gi, '');
  return normalized;
}

function isReadQuery(sql: string): boolean {
  return /^\s*(SELECT|PRAGMA|WITH\b[\s\S]*\bSELECT)\b/i.test(sql);
}

function bindAndRead(db: Database, sql: string, values: unknown[] = []) {
  const statement = db.prepare(sql);
  try {
    statement.bind(values as any[]);
    const rows: RowDataPacket[] = [];
    const fields = statement.getColumnNames();
    while (statement.step()) rows.push(statement.getAsObject() as RowDataPacket);
    return [rows, fields];
  } finally {
    statement.free();
  }
}

function execute(db: Database, sql: string, values: unknown[] = []): ResultSetHeader {
  const statement = db.prepare(sql);
  try {
    statement.bind(values as any[]);
    statement.step();
  } finally {
    statement.free();
  }
  return {
    insertId: Number(db.exec('SELECT last_insert_rowid() AS id')[0]?.values[0]?.[0] || 0),
    affectedRows: db.getRowsModified(),
    changedRows: db.getRowsModified(),
  };
}

async function persist(): Promise<void> {
  if (!database) return;
  const bytes = database.export();
  await fs.promises.mkdir(path.dirname(config.db.file), { recursive: true });
  await fs.promises.writeFile(config.db.file, Buffer.from(bytes));
}

function queuePersist(): Promise<void> {
  writeQueue = writeQueue.then(() => persist());
  return writeQueue;
}

function query<T = any>(sql: string, values: unknown[] = []): Promise<T> {
  if (!database) return Promise.reject(new Error('Database not initialized. Call initDb() first.'));
  const normalized = normalizeSql(sql);
  try {
    if (isReadQuery(normalized)) return Promise.resolve(bindAndRead(database, normalized, values) as T);
    const result = execute(database, normalized, values);
    return queuePersist().then(() => [result] as T);
  } catch (error) {
    return Promise.reject(error);
  }
}

function createPool(): SqlitePool {
  const connection: QueryConnection = {
    query,
    release: () => undefined,
    beginTransaction: async () => { database?.run('BEGIN'); },
    commit: async () => { database?.run('COMMIT'); await queuePersist(); },
    rollback: async () => { database?.run('ROLLBACK'); },
  };
  return {
    ...connection,
    getConnection: async () => connection,
    end: async () => {
      await queuePersist();
      database?.close();
      database = null;
      pool = null;
    },
  };
}

export function getPool(): SqlitePool {
  if (!pool) throw new Error('Database not initialized. Call initDb() first.');
  return pool;
}

async function runSchema(db: Database): Promise<void> {
  const schemaPath = path.join(__dirname, 'schema.sql');
  const schema = await fs.promises.readFile(schemaPath, 'utf8');
  for (const statement of schema.split(';').map(item => item.trim()).filter(Boolean)) {
    db.run(normalizeSql(statement));
  }
}

export async function initDb(): Promise<SqlitePool> {
  if (pool) return pool;
  sqlModule ||= await initSqlJs({
    locateFile: file => path.join(path.dirname(require.resolve('sql.js')), file),
  });
  const existing = fs.existsSync(config.db.file) ? await fs.promises.readFile(config.db.file) : undefined;
  database = new sqlModule.Database(existing && existing.length > 0 ? new Uint8Array(existing) : undefined);
  await runSchema(database);
  pool = createPool();
  await queuePersist();
  console.log(`[DB] Using SQLite: ${config.db.file}`);
  return pool;
}

export async function closeDb(): Promise<void> {
  if (pool) await pool.end();
}

export type { SqlitePool };
