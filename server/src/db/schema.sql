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
  is_active TINYINT DEFAULT 1,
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

CREATE TABLE IF NOT EXISTS drum_fills (
  id INT AUTO_INCREMENT PRIMARY KEY,
  style_id VARCHAR(32) NOT NULL,
  instrument VARCHAR(16) NOT NULL,
  midi_note INT NOT NULL,
  trigger_bar VARCHAR(16) NOT NULL,
  steps JSON NOT NULL,
  description TEXT,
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

CREATE TABLE IF NOT EXISTS instrument_presets (
  id INT AUTO_INCREMENT PRIMARY KEY,
  style_id VARCHAR(32) NOT NULL,
  role VARCHAR(16) NOT NULL,
  gm_program INT NOT NULL,
  gm_name VARCHAR(64) NOT NULL,
  priority INT DEFAULT 0,
  FOREIGN KEY (style_id) REFERENCES style_presets(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
