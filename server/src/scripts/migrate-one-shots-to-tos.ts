import fs from 'fs/promises';
import path from 'path';
import { closeDb, getPool, initDb } from '../db';
import { isTosStorageEnabled, saveUploadedAsset } from '../services/object-storage.service';

type OneShotRow = {
  id: number;
  file_path: string;
};

const LOCAL_DIR = path.resolve(__dirname, '../../public/samples/one-shots');
const OBJECT_PREFIX = process.env.TOS_ONE_SHOT_PREFIX || 'samples/one-shots';

async function main() {
  if (!isTosStorageEnabled()) {
    throw new Error('请先设置 OBJECT_STORAGE_PROVIDER=tos，再运行迁移脚本。');
  }

  await initDb();
  const pool = getPool();
  const [rows] = await pool.query(
    `SELECT id, file_path FROM one_shots WHERE file_path LIKE '/samples/one-shots/%'`,
  ) as [OneShotRow[], unknown];

  let migrated = 0;
  let skipped = 0;

  for (const row of rows) {
    const filename = path.basename(row.file_path);
    const localPath = path.join(LOCAL_DIR, filename);

    try {
      const buffer = await fs.readFile(localPath);
      const nextUrl = await saveUploadedAsset({
        buffer,
        filename,
        localDir: LOCAL_DIR,
        localPublicPrefix: '/samples/one-shots',
        objectPrefix: OBJECT_PREFIX,
      });

      await pool.query('UPDATE one_shots SET file_path = ? WHERE id = ?', [nextUrl, row.id]);
      migrated += 1;
      console.log(`[migrated] #${row.id} ${filename} -> ${nextUrl}`);
    } catch (error) {
      skipped += 1;
      console.warn(`[skipped] #${row.id} ${filename}:`, error instanceof Error ? error.message : error);
    }
  }

  console.log(`[done] migrated=${migrated}, skipped=${skipped}`);
}

main()
  .catch(error => {
    console.error('[failed]', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await closeDb();
  });
