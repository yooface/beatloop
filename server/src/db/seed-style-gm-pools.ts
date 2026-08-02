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

    const [rows] = await db.query<any[]>('SELECT gm_instrument_pool FROM style_presets WHERE id = ?', [styleId]);
    const current = rows[0]?.gm_instrument_pool;
    let hasPrimary = false;
    try {
      const parsed = typeof current === 'string' ? JSON.parse(current) : current;
      hasPrimary = Array.isArray(parsed?.primary) && parsed.primary.length > 0;
    } catch { /* use the bundled pool for malformed legacy values */ }
    if (hasPrimary) continue;
    const [result] = await db.query<any>(
      'UPDATE style_presets SET gm_instrument_pool = ? WHERE id = ?',
      [JSON.stringify(gmInstrumentPool), styleId],
    );
    updated += Number(result?.affectedRows || 0);
  }

  if (updated > 0) {
    console.log(`[DB] Seeded GM instrument pools for ${updated} style presets`);
  }
}
