import fs from 'node:fs/promises';
import mysql from 'mysql2/promise';

const db = {
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '1234',
  database: process.env.DB_NAME || 'beat_inspiration',
};

const inputPath = process.argv[2] || '1.json';

const idAliases = {
  'abstract-hip-hop': 'abstract-hiphop',
  'detroit-flint': 'detroit',
  'drake-type-beat': 'drake-type',
  'east-coast-boom-bap': 'east-coast',
  'jazz-hip-hop': 'jazz-hiphop',
  'juice-wrld-type-beat': 'juice-wrld-type',
  'latin-trap-reggaeton-rap': 'reggaeton-trap',
  'lil-peep-type-beat': 'lil-peep-type',
  'lo-fi-hip-hop': 'lofi-hiphop',
  'memphis-rap': 'memphis',
  'metro-boomin-type-beat': 'metro-boomin-type',
  'nujabes-type-beat': 'nujabes-type',
  'pierre-bourne-type-beat': 'pierre-bourne-type',
  'playboi-carti-type-beat': 'playboi-carti-type',
  'soul-sample': 'sample-soul',
  'travis-scott-type-beat': 'travis-scott-type',
  'west-coast-g-funk': 'west-coast',
  'xxxtentacion-type-beat': 'xxxtentacion-type',
};

function requireArray(value, fallback = []) {
  return Array.isArray(value) ? value : fallback;
}

function lines(items) {
  return requireArray(items).map(item => String(item).trim()).filter(Boolean).join('\n');
}

function normalizeProgression(item) {
  if (Array.isArray(item)) return item.map(part => String(part).trim()).filter(Boolean);
  const raw = String(item || '').trim();
  if (!raw) return [];
  const split = raw
    .replace(/[→>]/g, '-')
    .split(/\s+-\s+/)
    .map(part => part.trim())
    .filter(Boolean);
  return split.length > 1 ? split : [raw];
}

function normalizeStyle(raw) {
  const id = idAliases[raw.id] || raw.id;
  return {
    id,
    name: raw.name,
    parent_style: raw.category,
    description: raw.description || '',
    bpm_default: Number(raw.bpm_default || 140),
    bpm_min: Number(raw.bpm_min || 70),
    bpm_max: Number(raw.bpm_max || 180),
    recommended_keys: requireArray(raw.recommended_keys),
    swing: Number(raw.swing || 0),
    time_signature: '4/4',
    harmonic_character: lines(raw.harmonic_character),
    melodic_character: lines(raw.melodic_character),
    bass_character: lines(raw.bass_character),
    drum_character: lines(raw.drum_character),
    common_progressions: requireArray(raw.common_progressions).map(normalizeProgression).filter(item => item.length > 0),
    production_notes: lines(raw.production_notes),
    instrument_guidance: String(raw.instrument_guidance || '').trim(),
    is_active: 1,
  };
}

const sql = `
INSERT INTO style_presets (
  id, name, parent_style, description, bpm_default, bpm_min, bpm_max,
  recommended_keys, swing, time_signature, harmonic_character, melodic_character,
  bass_character, drum_character, common_progressions, production_notes,
  instrument_guidance, is_active
) VALUES (?, ?, ?, ?, ?, ?, ?, CAST(? AS JSON), ?, ?, ?, ?, ?, ?, CAST(? AS JSON), ?, ?, ?)
ON DUPLICATE KEY UPDATE
  name = VALUES(name),
  parent_style = VALUES(parent_style),
  description = VALUES(description),
  bpm_default = VALUES(bpm_default),
  bpm_min = VALUES(bpm_min),
  bpm_max = VALUES(bpm_max),
  recommended_keys = VALUES(recommended_keys),
  swing = VALUES(swing),
  time_signature = VALUES(time_signature),
  harmonic_character = VALUES(harmonic_character),
  melodic_character = VALUES(melodic_character),
  bass_character = VALUES(bass_character),
  drum_character = VALUES(drum_character),
  common_progressions = VALUES(common_progressions),
  production_notes = VALUES(production_notes),
  instrument_guidance = VALUES(instrument_guidance),
  is_active = VALUES(is_active)
`;

const raw = JSON.parse(await fs.readFile(inputPath, 'utf8'));
if (!Array.isArray(raw)) throw new Error(`${inputPath} must contain a JSON array`);

const styles = raw.map(normalizeStyle);
const ids = new Set(styles.map(style => style.id));
if (ids.size !== styles.length) {
  const duplicates = styles.map(style => style.id).filter((id, index, array) => array.indexOf(id) !== index);
  throw new Error(`Duplicate normalized ids: ${[...new Set(duplicates)].join(', ')}`);
}

const conn = await mysql.createConnection(db);
try {
  for (const s of styles) {
    await conn.execute(sql, [
      s.id, s.name, s.parent_style, s.description,
      s.bpm_default, s.bpm_min, s.bpm_max,
      JSON.stringify(s.recommended_keys), s.swing, s.time_signature,
      s.harmonic_character, s.melodic_character, s.bass_character, s.drum_character,
      JSON.stringify(s.common_progressions), s.production_notes, s.instrument_guidance, s.is_active,
    ]);
  }

  await conn.execute(
    `UPDATE style_presets
     SET is_active = 0
     WHERE id NOT IN (${styles.map(() => '?').join(',')})`,
    [...ids],
  );

  console.log(`Imported ${styles.length} styles from ${inputPath}`);
  console.log(`Active ids: ${[...ids].sort().join(', ')}`);
} finally {
  await conn.end();
}
