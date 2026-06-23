CREATE TABLE IF NOT EXISTS style_presets (
  id VARCHAR(32) PRIMARY KEY,
  name VARCHAR(64) NOT NULL,
  parent_style VARCHAR(16) NOT NULL,
  description TEXT,
  bpm_default INT DEFAULT 140,
  bpm_min INT DEFAULT 70,
  bpm_max INT DEFAULT 180,
  recommended_keys JSON,
  swing DOUBLE DEFAULT 0,
  time_signature VARCHAR(8) DEFAULT '4/4',
  harmonic_character TEXT,
  melodic_character TEXT,
  bass_character TEXT,
  drum_character TEXT,
  common_progressions JSON,
  production_notes TEXT,
  instrument_guidance TEXT,
  gm_instrument_pool JSON,
  is_active TINYINT DEFAULT 1,
  is_featured TINYINT DEFAULT 0,
  featured_order INT DEFAULT 0,
  display_tags JSON,
  mood_tags JSON,
  sound_tags JSON,
  search_aliases JSON,
  card_description VARCHAR(255) DEFAULT '',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS drum_templates (
  id INT AUTO_INCREMENT PRIMARY KEY,
  style_id VARCHAR(32) NOT NULL,
  instrument VARCHAR(16) NOT NULL,
  midi_note INT NOT NULL,
  bar_length INT DEFAULT 1,
  grid_division INT DEFAULT 16,
  steps JSON NOT NULL,
  swing DOUBLE DEFAULT 0,
  humanize_amount DOUBLE DEFAULT 0.05,
  description TEXT,
  is_active TINYINT DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (style_id) REFERENCES style_presets(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS prompt_templates (
  id VARCHAR(32) PRIMARY KEY,
  name VARCHAR(64) NOT NULL,
  content TEXT NOT NULL,
  version INT DEFAULT 1,
  is_active TINYINT DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS prompt_versions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  prompt_id VARCHAR(32) NOT NULL,
  version INT NOT NULL,
  content TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_prompt_version (prompt_id, version DESC)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS instrument_types (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(32) NOT NULL UNIQUE,
  category VARCHAR(16) NOT NULL DEFAULT 'melodic',
  midi_note INT DEFAULT NULL,
  is_active TINYINT DEFAULT 1
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS one_shots (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(64) NOT NULL,
  instrument_type VARCHAR(16) NOT NULL,
  role VARCHAR(16) DEFAULT NULL,
  file_path VARCHAR(255) NOT NULL,
  key_root VARCHAR(8) DEFAULT 'C',
  key_root_midi INT DEFAULT 60,
  is_default TINYINT DEFAULT 0,
  description TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS style_instruments (
  style_id VARCHAR(32) NOT NULL,
  role VARCHAR(16) NOT NULL,
  one_shot_id INT NOT NULL,
  PRIMARY KEY (style_id, role)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS style_midi_references (
  id VARCHAR(64) PRIMARY KEY,
  style_id VARCHAR(32) NOT NULL,
  sub_style_id VARCHAR(32) NOT NULL,
  title VARCHAR(128) NOT NULL,
  original_file_name VARCHAR(255) NOT NULL,
  file_path VARCHAR(255) NOT NULL,
  `key` VARCHAR(32) NOT NULL,
  bpm INT NOT NULL,
  bars INT NOT NULL,
  quality ENUM('curated','dev-placeholder') NOT NULL DEFAULT 'curated',
  enabled TINYINT(1) NOT NULL DEFAULT 1,
  loop_type ENUM('hook_melody','arp_loop','chord_melody','unknown') NOT NULL DEFAULT 'unknown',
  layout ENUM('single_line','arp_with_topline','integrated_chord_melody') NOT NULL DEFAULT 'single_line',
  rating TINYINT NOT NULL DEFAULT 4,
  approved TINYINT(1) NOT NULL DEFAULT 1,
  tags JSON NULL,
  notes TEXT NULL,
  pattern_card MEDIUMTEXT NOT NULL,
  melody_dsl JSON NOT NULL,
  analysis_json JSON NOT NULL,
  warnings JSON NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_reference_style (style_id, sub_style_id, enabled, quality)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS discovery_tags (
  id VARCHAR(32) PRIMARY KEY,
  type ENUM('mood','sound') NOT NULL,
  label VARCHAR(32) NOT NULL,
  subtitle VARCHAR(128) DEFAULT '',
  icon VARCHAR(64) NOT NULL,
  sort_order INT DEFAULT 0,
  is_active TINYINT(1) DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  email VARCHAR(255) NOT NULL UNIQUE,
  nickname VARCHAR(64) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  is_active TINYINT(1) DEFAULT 1,
  daily_generation_limit_override INT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS generation_history (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  style VARCHAR(32) NOT NULL,
  sub_style VARCHAR(32) NOT NULL,
  `key` VARCHAR(16) NOT NULL,
  bpm INT NOT NULL,
  bars INT NOT NULL,
  model_name VARCHAR(64) DEFAULT '',
  model_id INT DEFAULT 0,
  generation_type VARCHAR(16) DEFAULT 'beat',
  batch_id VARCHAR(64) DEFAULT NULL,
  composition_json JSON NOT NULL,
  is_starred TINYINT(1) DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS ai_models (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(64) NOT NULL,
  provider ENUM('claude','openai','compatible') NOT NULL DEFAULT 'compatible',
  model_id VARCHAR(128) NOT NULL,
  api_key VARCHAR(512) NOT NULL,
  endpoint_url VARCHAR(512),
  api_protocol VARCHAR(32) NOT NULL DEFAULT 'chat_completions',
  is_default TINYINT(1) DEFAULT 0,
  is_active TINYINT(1) DEFAULT 1,
  sort_order INT DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS user_models (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  name VARCHAR(64) NOT NULL,
  provider ENUM('claude','openai','compatible') NOT NULL DEFAULT 'compatible',
  model_id VARCHAR(128) NOT NULL,
  api_key VARCHAR(512) NOT NULL,
  endpoint_url VARCHAR(512),
  api_protocol VARCHAR(32) NOT NULL DEFAULT 'chat_completions',
  is_active TINYINT(1) DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
