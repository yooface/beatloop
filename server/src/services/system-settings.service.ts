import { getPool } from '../db/connection';

export interface SystemSettings {
  guestDailyGenerationLimit: number;
  freeUserDailyGenerationLimit: number;
  guestHistoryGroupLimit: number;
  hideCompleteBeatMode: boolean;
  beatIdeaGenerationCount: number;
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
  hideCompleteBeatMode: false,
  beatIdeaGenerationCount: 6,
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
  hideCompleteBeatMode: {
    key: 'hide_complete_beat_mode',
    label: '隐藏完整 Beat 模式',
    description: '开启后，客户端隐藏完整 Beat 生成入口和历史入口。',
  },
  beatIdeaGenerationCount: {
    key: 'beat_idea_generation_count',
    label: 'Beat 灵感一次生成条数',
    description: '每次生成 Beat 灵感时要求 AI 返回的灵感数量，范围 1-12。',
  },
  deepseekFlashCacheHitInputCnyPerMTokens: {
    key: 'deepseek_flash_cache_hit_input_cny_per_m_tokens',
    label: 'DeepSeek v4-flash 缓存命中输入单价',
    description: '单位：CNY / 1M tokens。',
  },
  deepseekFlashCacheMissInputCnyPerMTokens: {
    key: 'deepseek_flash_cache_miss_input_cny_per_m_tokens',
    label: 'DeepSeek v4-flash 缓存未命中输入单价',
    description: '单位：CNY / 1M tokens。',
  },
  deepseekFlashOutputCnyPerMTokens: {
    key: 'deepseek_flash_output_cny_per_m_tokens',
    label: 'DeepSeek v4-flash 输出单价',
    description: '单位：CNY / 1M tokens。',
  },
  deepseekProCacheHitInputCnyPerMTokens: {
    key: 'deepseek_pro_cache_hit_input_cny_per_m_tokens',
    label: 'DeepSeek v4-pro 缓存命中输入单价',
    description: '单位：CNY / 1M tokens。',
  },
  deepseekProCacheMissInputCnyPerMTokens: {
    key: 'deepseek_pro_cache_miss_input_cny_per_m_tokens',
    label: 'DeepSeek v4-pro 缓存未命中输入单价',
    description: '单位：CNY / 1M tokens。',
  },
  deepseekProOutputCnyPerMTokens: {
    key: 'deepseek_pro_output_cny_per_m_tokens',
    label: 'DeepSeek v4-pro 输出单价',
    description: '单位：CNY / 1M tokens。',
  },
};

const KEY_TO_FIELD = Object.entries(SETTING_META).reduce<Record<string, keyof SystemSettings>>((acc, [field, meta]) => {
  acc[meta.key] = field as keyof SystemSettings;
  return acc;
}, {});

const INTEGER_FIELDS = new Set<keyof SystemSettings>([
  'guestDailyGenerationLimit',
  'freeUserDailyGenerationLimit',
  'guestHistoryGroupLimit',
  'beatIdeaGenerationCount',
]);

const BOOLEAN_FIELDS = new Set<keyof SystemSettings>([
  'hideCompleteBeatMode',
]);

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

function normalizeBoolean(value: unknown, fallback: boolean) {
  if (typeof value === 'boolean') return value;
  if (value === 1 || value === '1' || value === 'true') return true;
  if (value === 0 || value === '0' || value === 'false') return false;
  return fallback;
}

function normalizeSettingValue<T extends keyof SystemSettings>(
  field: T,
  value: unknown,
  fallback: SystemSettings[T],
): SystemSettings[T] {
  if (BOOLEAN_FIELDS.has(field)) return normalizeBoolean(value, fallback as boolean) as SystemSettings[T];
  if (field === 'beatIdeaGenerationCount') {
    return Math.max(1, Math.min(12, normalizePositiveInteger(value, fallback as number))) as SystemSettings[T];
  }
  if (INTEGER_FIELDS.has(field)) return normalizePositiveInteger(value, fallback as number) as SystemSettings[T];
  return normalizePositiveNumber(value, fallback as number) as SystemSettings[T];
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
      `INSERT INTO system_settings (\`key\`, value_json, label, description)
       VALUES (?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE label = VALUES(label), description = VALUES(description)`,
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
    (settings as any)[field] = normalizeSettingValue(field, row.value_json, DEFAULT_SETTINGS[field]);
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
    (next as any)[field] = normalizeSettingValue(field, patch[field], current[field]);
    const meta = SETTING_META[field];
    await pool.query('UPDATE system_settings SET value_json = ? WHERE `key` = ?', [
      JSON.stringify(next[field]),
      meta.key,
    ]);
  }

  cached = { value: next, expiresAt: Date.now() + CACHE_MS };
  return next;
}
