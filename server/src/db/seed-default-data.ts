import { GM_MELODIC } from '../data/gm-instruments';
import { getPool } from './connection';
import publicSeed from './default-data.json';
import publicLibrary from './public-library.json';
import legacyStylePresets from './legacy-style-presets.json';

const DISCOVERY_TAGS = [
  ['dreamy', 'mood', '梦幻', 'airy / cloud / ambient', 'mdi:weather-night', 10],
  ['dark', 'mood', '阴暗', 'dark / drill / horror', 'mdi:moon-waning-crescent', 20],
  ['sad', 'mood', '伤感', 'emo / guitar / melancholy', 'mdi:heart-broken-outline', 30],
  ['retro', 'mood', '复古', 'dusty / jazz / sample', 'mdi:record-player', 40],
  ['aggressive', 'mood', '攻击性', 'rage / metal / distortion', 'mdi:flash-outline', 50],
  ['club', 'mood', 'Club', 'bounce / dance / dembow', 'mdi:disc-player', 60],
  ['experimental', 'mood', '实验', 'abstract / glitch / texture', 'mdi:shape-outline', 70],
  ['808', 'sound', '808', 'sub / slide / low end', 'mdi:sine-wave', 10],
  ['guitar', 'sound', '吉他', 'nylon / emo / riff', 'mdi:guitar-acoustic', 20],
  ['rhodes', 'sound', 'Rhodes', 'keys / warm chords', 'mdi:piano', 30],
  ['sample', 'sound', '采样', 'soul / vinyl / chops', 'mdi:waveform', 40],
  ['heavy-drums', 'sound', '鼓很重', 'hard kick / bounce', 'game-icons:drum-kit', 50],
  ['melody-first', 'sound', '旋律优先', 'lead / hook / motif', 'mdi:music-note-eighth', 60],
  ['pad', 'sound', '氛围 Pad', 'texture / atmosphere', 'mdi:blur', 70],
  ['club-drums', 'sound', 'Club Drums', 'jersey / garage / house', 'mdi:metronome', 80],
] as const;

function nullableJson(value: unknown): string | null {
  if (value === undefined || value === null) return null;
  return JSON.stringify(value);
}

/** SQLite 只接受基础类型绑定值；旧版种子中的 JSON 字段在导出后会是数组或对象。 */
function sqliteText(value: unknown): string | null {
  if (value === undefined || value === null) return null;
  return typeof value === 'string' ? value : JSON.stringify(value);
}

/** 首次启动只写入公开的风格知识，不写入任何模型、历史或个人配置。 */
export async function seedDefaultData(): Promise<void> {
  const db = getPool();
  // 以旧版本地素材库为唯一公开风格种子。INSERT OR IGNORE 能保留用户在本地
  // 素材库中对已有风格的编辑，也不会写入模型、历史或其他个人数据。
  for (const style of legacyStylePresets) {
    await db.query(
          `INSERT OR IGNORE INTO style_presets
           (id, name, parent_style, description, bpm_default, bpm_min, bpm_max, recommended_keys,
            swing, time_signature, harmonic_character, melodic_character, bass_character, drum_character,
            common_progressions, production_notes, instrument_guidance, gm_instrument_pool, is_active,
            is_featured, featured_order, display_tags, mood_tags, sound_tags, search_aliases, card_description)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            style.id,
            style.name,
            style.parent_style,
            style.description,
            style.bpm_default,
            style.bpm_min,
            style.bpm_max,
            sqliteText(style.recommended_keys),
            style.swing,
            style.time_signature,
            style.harmonic_character,
            style.melodic_character,
            style.bass_character,
            style.drum_character,
            sqliteText(style.common_progressions),
            style.production_notes,
            style.instrument_guidance,
            sqliteText(style.gm_instrument_pool),
            style.is_active,
            style.is_featured,
            style.featured_order,
            sqliteText(style.display_tags),
            sqliteText(style.mood_tags),
            sqliteText(style.sound_tags),
            sqliteText(style.search_aliases),
            style.card_description,
          ],
    );
  }

  const [tagCountRows] = await db.query<any[]>('SELECT COUNT(*) AS count FROM discovery_tags');
  if (Number(tagCountRows[0]?.count || 0) === 0) {
    for (const tag of DISCOVERY_TAGS) {
      await db.query(
        'INSERT OR IGNORE INTO discovery_tags (id, type, label, subtitle, icon, sort_order) VALUES (?, ?, ?, ?, ?, ?)',
        [...tag],
      );
    }
  }

  const [instrumentCountRows] = await db.query<any[]>('SELECT COUNT(*) AS count FROM instrument_types');
  if (Number(instrumentCountRows[0]?.count || 0) === 0) {
    const instruments: Array<[string, string, number | null]> = [
      ...Object.entries(GM_MELODIC).map(([program, name]) => [name, 'melodic', Number(program)] as [string, string, number]),
      ['Kick', 'drum', 36], ['Snare', 'drum', 38], ['Closed Hihat', 'drum', 42], ['Open Hihat', 'drum', 46],
      ['Clap', 'drum', 39], ['Percussion', 'drum', 70],
    ];
    for (const [name, category, midiNote] of instruments) {
      await db.query('INSERT OR IGNORE INTO instrument_types (name, category, midi_note) VALUES (?, ?, ?)', [name, category, midiNote]);
    }
  }

  const [drumCountRows] = await db.query<any[]>('SELECT COUNT(*) AS count FROM drum_templates');
  if (Number(drumCountRows[0]?.count || 0) === 0) {
    for (const row of publicSeed.drumTemplates) {
      await db.query(
        `INSERT OR IGNORE INTO drum_templates
         (id, style_id, instrument, midi_note, bar_length, grid_division, steps, swing, humanize_amount, description, is_active, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [row.id, row.style_id, row.instrument, row.midi_note, row.bar_length, row.grid_division, row.steps, row.swing, row.humanize_amount, row.description, row.is_active, row.created_at, row.updated_at],
      );
    }
  }

  const [promptCountRows] = await db.query<any[]>('SELECT COUNT(*) AS count FROM prompt_templates');
  if (Number(promptCountRows[0]?.count || 0) === 0) {
    for (const row of publicSeed.promptTemplates) {
      await db.query(
        'INSERT OR IGNORE INTO prompt_templates (id, name, content, version, is_active, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
        [row.id, row.name, row.content, row.version, row.is_active, row.created_at, row.updated_at],
      );
    }
  }

  const [oneShotCountRows] = await db.query<any[]>('SELECT COUNT(*) AS count FROM one_shots');
  if (Number(oneShotCountRows[0]?.count || 0) === 0) {
    for (const row of publicSeed.oneShots) {
      await db.query(
        `INSERT OR IGNORE INTO one_shots
         (id, name, instrument_type, role, file_path, key_root, key_root_midi, is_default, description, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [row.id, row.name, row.instrument_type, row.role, row.file_path, row.key_root, row.key_root_midi, row.is_default, row.description, row.created_at],
      );
    }
  }

  const [assignmentCountRows] = await db.query<any[]>('SELECT COUNT(*) AS count FROM style_instruments');
  if (Number(assignmentCountRows[0]?.count || 0) === 0) {
    for (const row of publicSeed.styleInstruments) {
      await db.query('INSERT OR IGNORE INTO style_instruments (style_id, role, one_shot_id) VALUES (?, ?, ?)', [row.style_id, row.role, row.one_shot_id]);
    }
  }

  // 参考 MIDI 与鼓 MIDI Key 是公开的内置创作素材，不应因切换到 SQLite 而消失。
  // 只在对应表为空时恢复，避免覆盖用户后来在本地素材库中的修改。
  const [referenceCountRows] = await db.query<any[]>('SELECT COUNT(*) AS count FROM style_midi_references');
  if (Number(referenceCountRows[0]?.count || 0) === 0) {
    for (const row of publicLibrary.midiReferences) {
      await db.query(
        `INSERT OR IGNORE INTO style_midi_references
         (id, style_id, sub_style_id, title, original_file_name, file_path, "key", bpm, bars, quality, enabled,
          loop_type, layout, rating, approved, tags, notes, pattern_card, melody_dsl, analysis_json, warnings, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          row.id, row.style_id, row.sub_style_id, row.title, row.original_file_name, row.file_path, row.key, row.bpm, row.bars,
          row.quality, row.enabled, row.loop_type, row.layout, row.rating, row.approved, nullableJson(row.tags), row.notes,
          row.pattern_card, JSON.stringify(row.melody_dsl || []), JSON.stringify(row.analysis_json || {}), nullableJson(row.warnings),
          row.created_at, row.updated_at,
        ],
      );
    }
  }

  // 当前发行版严格以旧 MySQL 的 357 条参考 MIDI 为准，不再追加后续补充记录。
  for (const row of [] as any[]) {
    await db.query(
      `INSERT OR IGNORE INTO style_midi_references
       (id, style_id, sub_style_id, title, original_file_name, file_path, "key", bpm, bars, quality, enabled,
        loop_type, layout, rating, approved, tags, notes, pattern_card, melody_dsl, analysis_json, warnings, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        row.id, row.style_id, row.sub_style_id, row.title, row.original_file_name, row.file_path, row.key, row.bpm, row.bars,
        row.quality, row.enabled, row.loop_type, row.layout, row.rating, row.approved, nullableJson(row.tags), row.notes,
        row.pattern_card, JSON.stringify(row.melody_dsl || []), JSON.stringify(row.analysis_json || {}), nullableJson(row.warnings),
        row.created_at, row.updated_at,
      ],
    );
  }

  const [kitCountRows] = await db.query<any[]>('SELECT COUNT(*) AS count FROM style_drum_midi_kits');
  if (Number(kitCountRows[0]?.count || 0) === 0) {
    for (const row of publicLibrary.styleDrumMidiKits) {
      await db.query(
        `INSERT OR IGNORE INTO style_drum_midi_kits
         (id, style_id, name, enabled, quality, rating, notes, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [row.id, row.style_id, row.name, row.enabled, row.quality, row.rating, row.notes, row.created_at, row.updated_at],
      );
    }
  }

  const [partCountRows] = await db.query<any[]>('SELECT COUNT(*) AS count FROM style_drum_midi_parts');
  if (Number(partCountRows[0]?.count || 0) === 0) {
    for (const row of publicLibrary.styleDrumMidiParts) {
      await db.query(
        `INSERT OR IGNORE INTO style_drum_midi_parts
         (id, kit_id, instrument, original_file_name, file_path, bpm, bars, note_count, target_midi_note,
          pattern_card, notes_json, warnings, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          row.id, row.kit_id, row.instrument, row.original_file_name, row.file_path, row.bpm, row.bars, row.note_count,
          row.target_midi_note, row.pattern_card, JSON.stringify(row.notes_json || []), nullableJson(row.warnings), row.created_at,
        ],
      );
    }
  }

}
