-- Beat Loop 本地数据库（SQLite）。
-- 每个桌面用户的数据库位于 Electron userData/beat-loop.sqlite，仓库不携带任何用户记录。

CREATE TABLE IF NOT EXISTS style_presets (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  parent_style TEXT NOT NULL,
  description TEXT,
  bpm_default INTEGER DEFAULT 140,
  bpm_min INTEGER DEFAULT 70,
  bpm_max INTEGER DEFAULT 180,
  recommended_keys TEXT,
  swing REAL DEFAULT 0,
  time_signature TEXT DEFAULT '4/4',
  harmonic_character TEXT,
  melodic_character TEXT,
  bass_character TEXT,
  drum_character TEXT,
  common_progressions TEXT,
  production_notes TEXT,
  instrument_guidance TEXT,
  gm_instrument_pool TEXT,
  is_active INTEGER DEFAULT 1,
  is_featured INTEGER DEFAULT 0,
  featured_order INTEGER DEFAULT 0,
  display_tags TEXT,
  mood_tags TEXT,
  sound_tags TEXT,
  search_aliases TEXT,
  card_description TEXT DEFAULT '',
  created_at TEXT DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS drum_templates (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  style_id TEXT NOT NULL,
  instrument TEXT NOT NULL,
  midi_note INTEGER NOT NULL,
  bar_length INTEGER DEFAULT 1,
  grid_division INTEGER DEFAULT 16,
  steps TEXT NOT NULL,
  swing REAL DEFAULT 0,
  humanize_amount REAL DEFAULT 0.05,
  description TEXT,
  is_active INTEGER DEFAULT 1,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS prompt_templates (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  content TEXT NOT NULL,
  version INTEGER DEFAULT 1,
  is_active INTEGER DEFAULT 1,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS prompt_versions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  prompt_id TEXT NOT NULL,
  version INTEGER NOT NULL,
  content TEXT NOT NULL,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS instrument_types (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL UNIQUE,
  category TEXT NOT NULL DEFAULT 'melodic',
  midi_note INTEGER,
  is_active INTEGER DEFAULT 1
);

CREATE TABLE IF NOT EXISTS one_shots (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  instrument_type TEXT NOT NULL,
  role TEXT,
  file_path TEXT NOT NULL,
  key_root TEXT DEFAULT 'C',
  key_root_midi INTEGER DEFAULT 60,
  is_default INTEGER DEFAULT 0,
  description TEXT,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS style_instruments (
  style_id TEXT NOT NULL,
  role TEXT NOT NULL,
  one_shot_id INTEGER NOT NULL,
  PRIMARY KEY (style_id, role)
);

CREATE TABLE IF NOT EXISTS style_midi_references (
  id TEXT PRIMARY KEY,
  style_id TEXT NOT NULL,
  sub_style_id TEXT NOT NULL,
  title TEXT NOT NULL,
  original_file_name TEXT NOT NULL,
  file_path TEXT NOT NULL,
  "key" TEXT NOT NULL,
  bpm INTEGER NOT NULL,
  bars INTEGER NOT NULL,
  quality TEXT NOT NULL DEFAULT 'curated',
  enabled INTEGER NOT NULL DEFAULT 1,
  loop_type TEXT NOT NULL DEFAULT 'unknown',
  layout TEXT NOT NULL DEFAULT 'single_line',
  rating INTEGER NOT NULL DEFAULT 4,
  approved INTEGER NOT NULL DEFAULT 1,
  tags TEXT,
  notes TEXT,
  pattern_card TEXT NOT NULL,
  melody_dsl TEXT NOT NULL,
  analysis_json TEXT NOT NULL,
  warnings TEXT,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS discovery_tags (
  id TEXT PRIMARY KEY,
  type TEXT NOT NULL,
  label TEXT NOT NULL,
  subtitle TEXT DEFAULT '',
  icon TEXT NOT NULL,
  sort_order INTEGER DEFAULT 0,
  is_active INTEGER DEFAULT 1,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS ai_models (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  provider TEXT NOT NULL DEFAULT 'compatible',
  model_id TEXT NOT NULL,
  api_key TEXT NOT NULL,
  endpoint_url TEXT,
  api_protocol TEXT NOT NULL DEFAULT 'chat_completions',
  is_default INTEGER DEFAULT 0,
  is_active INTEGER DEFAULT 1,
  sort_order INTEGER DEFAULT 0,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS style_drum_midi_kits (
  id TEXT PRIMARY KEY,
  style_id TEXT NOT NULL,
  name TEXT NOT NULL,
  enabled INTEGER NOT NULL DEFAULT 1,
  quality TEXT NOT NULL DEFAULT 'curated',
  rating INTEGER NOT NULL DEFAULT 4,
  notes TEXT,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS style_drum_midi_parts (
  id TEXT PRIMARY KEY,
  kit_id TEXT NOT NULL,
  instrument TEXT NOT NULL,
  original_file_name TEXT NOT NULL,
  file_path TEXT NOT NULL,
  bpm INTEGER NOT NULL,
  bars INTEGER NOT NULL,
  note_count INTEGER NOT NULL,
  target_midi_note INTEGER NOT NULL DEFAULT 72,
  pattern_card TEXT NOT NULL,
  notes_json TEXT NOT NULL,
  warnings TEXT,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP
);
