import { getPool } from '../db/connection';

export interface SystemSettings {
  guestDailyGenerationLimit: number;
  freeUserDailyGenerationLimit: number;
  guestHistoryGroupLimit: number;
  deepseekFlashCacheHitInputCnyPerMTokens: number;
  deepseekFlashCacheMissInputCnyPerMTokens: number;
  deepseekFlashOutputCnyPerMTokens: number;
  deepseekProCacheHitInputCnyPerMTokens: number;
  deepseekProCacheMissInputCnyPerMTokens: number;
  deepseekProOutputCnyPerMTokens: number;
}

const DEFAULT_SETTINGS: SystemSettings = {
  guestDailyGenerationLimit: 1,
  freeUserDailyGenerationLimit: 2,
  guestHistoryGroupLimit: 5,
  deepseekFlashCacheHitInputCnyPerMTokens: 0.02,
  deepseekFlashCacheMissInputCnyPerMTokens: 1,
  deepseekFlashOutputCnyPerMTokens: 2,
  deepseekProCacheHitInputCnyPerMTokens: 0.025,
  deepseekProCacheMissInputCnyPerMTokens: 3,
  deepseekProOutputCnyPerMTokens: 6,
};

const SETTING_META: Record<keyof SystemSettings, { key: string; label: string; description: string }> = {
  guestDailyGenerationLimit: {
    key: 'guest_daily_generation_limit',
    label: '游客每日生成次数',
    description: '未登录用户每天可调用 AI 生成的次数。',
  },
  freeUserDailyGenerationLimit: {
    key: 'free_user_daily_generation_limit',
    label: '免费用户每日生成次数',
    description: '已登录但未付费用户每天可调用 AI 生成的次数。',
  },
  guestHistoryGroupLimit: {
    key: 'guest_history_group_limit',
    label: '游客历史记录组数',
    description: '未登录用户本地历史最多保留几次生成。Beat 灵感的一批结果算 1 组。',
  },
  deepseekFlashCacheHitInputCnyPerMTokens: {
    key: 'deepseek_flash_cache_hit_input_cny_per_m_tokens',
    label: 'DeepSeek v4-flash 缓存命中输入单价',
    description: 'DeepSeek v4-flash prompt cache hit 输入价格，单位为 CNY / 1M tokens。',
  },
  deepseekFlashCacheMissInputCnyPerMTokens: {
    key: 'deepseek_flash_cache_miss_input_cny_per_m_tokens',
    label: 'DeepSeek v4-flash 缓存未命中输入单价',
    description: 'DeepSeek v4-flash prompt cache miss 输入价格，单位为 CNY / 1M tokens。',
  },
  deepseekFlashOutputCnyPerMTokens: {
    key: 'deepseek_flash_output_cny_per_m_tokens',
    label: 'DeepSeek v4-flash 输出单价',
    description: 'DeepSeek v4-flash completion 输出价格，单位为 CNY / 1M tokens。',
  },
  deepseekProCacheHitInputCnyPerMTokens: {
    key: 'deepseek_pro_cache_hit_input_cny_per_m_tokens',
    label: 'DeepSeek v4-pro 缓存命中输入单价',
    description: 'DeepSeek v4-pro prompt cache hit 输入价格，单位为 CNY / 1M tokens。',
  },
  deepseekProCacheMissInputCnyPerMTokens: {
    key: 'deepseek_pro_cache_miss_input_cny_per_m_tokens',
    label: 'DeepSeek v4-pro 缓存未命中输入单价',
    description: 'DeepSeek v4-pro prompt cache miss 输入价格，单位为 CNY / 1M tokens。',
  },
  deepseekProOutputCnyPerMTokens: {
    key: 'deepseek_pro_output_cny_per_m_tokens',
    label: 'DeepSeek v4-pro 输出单价',
    description: 'DeepSeek v4-pro completion 输出价格，单位为 CNY / 1M tokens。',
  },
};

const KEY_TO_FIELD = Object.entries(SETTING_META).reduce<Record<string, keyof SystemSettings>>((acc, [field, meta]) => {
  acc[meta.key] = field as keyof SystemSettings;
  return acc;
}, {});

let cached: { value: SystemSettings; expiresAt: number } | null = null;
const CACHE_MS = 30_000;

function normalizePositiveInteger(value: unknown, fallback: number) {
  const next = Number(value);
  if (!Number.isFinite(next)) return fallback;
  return Math.max(0, Math.floor(next));
}

function normalizePositiveNumber(value: unknown, fallback: number) {
  const next = Number(value);
  if (!Number.isFinite(next)) return fallback;
  return Math.max(0, next);
}

const INTEGER_FIELDS = new Set<keyof SystemSettings>([
  'guestDailyGenerationLimit',
  'freeUserDailyGenerationLimit',
  'guestHistoryGroupLimit',
]);

function normalizeSettingValue(field: keyof SystemSettings, value: unknown, fallback: number) {
  return INTEGER_FIELDS.has(field)
    ? normalizePositiveInteger(value, fallback)
    : normalizePositiveNumber(value, fallback);
}

export async function ensureSystemSettingsTable() {
  const pool = getPool();
  await pool.query(`CREATE TABLE IF NOT EXISTS system_settings (
    \`key\` VARCHAR(64) PRIMARY KEY,
    value_json JSON NOT NULL,
    label VARCHAR(64) NOT NULL DEFAULT '',
    description VARCHAR(255) NOT NULL DEFAULT '',
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);

  for (const [field, meta] of Object.entries(SETTING_META) as [keyof SystemSettings, typeof SETTING_META[keyof SystemSettings]][]) {
    await pool.query(
      `INSERT IGNORE INTO system_settings (\`key\`, value_json, label, description) VALUES (?, ?, ?, ?)`,
      [meta.key, JSON.stringify(DEFAULT_SETTINGS[field]), meta.label, meta.description],
    );
  }
}

export async function getSystemSettings(): Promise<SystemSettings> {
  if (cached && cached.expiresAt > Date.now()) return cached.value;

  const [rows] = await getPool().query('SELECT `key`, value_json FROM system_settings') as any;
  const settings = { ...DEFAULT_SETTINGS };

  for (const row of rows || []) {
    const field = KEY_TO_FIELD[row.key];
    if (!field) continue;
    settings[field] = normalizeSettingValue(field, row.value_json, DEFAULT_SETTINGS[field]);
  }

  cached = { value: settings, expiresAt: Date.now() + CACHE_MS };
  return settings;
}

export async function updateSystemSettings(patch: Partial<SystemSettings>): Promise<SystemSettings> {
  const pool = getPool();
  const current = await getSystemSettings();
  const next: SystemSettings = { ...current };

  for (const field of Object.keys(DEFAULT_SETTINGS) as Array<keyof SystemSettings>) {
    if (patch[field] === undefined) continue;
    next[field] = normalizeSettingValue(field, patch[field], current[field]);
    const meta = SETTING_META[field];
    await pool.query('UPDATE system_settings SET value_json = ? WHERE `key` = ?', [
      JSON.stringify(next[field]),
      meta.key,
    ]);
  }

  cached = { value: next, expiresAt: Date.now() + CACHE_MS };
  return next;
}
