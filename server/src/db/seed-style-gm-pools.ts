import type { ResultSetHeader } from 'mysql2/promise';
import { STYLE_GM_INSTRUMENT_POOLS, STYLE_GM_POOL_ALIASES } from '../data/style-gm-instrument-pools';
import { getPool } from './connection';

function resolvePool(styleId: string) {
  return STYLE_GM_INSTRUMENT_POOLS[styleId]
    || STYLE_GM_INSTRUMENT_POOLS[STYLE_GM_POOL_ALIASES[styleId]];
}

export async function seedStyleGmInstrumentPools(): Promise<void> {
  const db = getPool();
  const styleIds = Array.from(new Set([
    ...Object.keys(STYLE_GM_INSTRUMENT_POOLS),
    ...Object.keys(STYLE_GM_POOL_ALIASES),
  ]));

  let updated = 0;

  for (const styleId of styleIds) {
    const gmInstrumentPool = resolvePool(styleId);
    if (!gmInstrumentPool) continue;

    const [result] = await db.query<ResultSetHeader>(
      `UPDATE style_presets
       SET gm_instrument_pool = ?
       WHERE id = ?
         AND (
           gm_instrument_pool IS NULL
           OR JSON_LENGTH(gm_instrument_pool) = 0
           OR COALESCE(JSON_LENGTH(JSON_EXTRACT(gm_instrument_pool, '$.primary')), 0) = 0
         )`,
      [JSON.stringify(gmInstrumentPool), styleId],
    );

    updated += result.affectedRows;
  }

  if (updated > 0) {
    console.log(`[DB] Seeded GM instrument pools for ${updated} style presets`);
  }
}
