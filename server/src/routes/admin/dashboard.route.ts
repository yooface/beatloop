import { Router } from 'express';
import { getPool } from '../../db/connection';

const router = Router();

type HistoryRow = {
  id: number;
  style: string;
  sub_style: string;
  model_name: string;
  generation_type: string;
  batch_id: string | null;
  composition_json: any;
  is_starred: number | boolean;
  created_at: string | Date;
};

function parsePlan(value: unknown) {
  if (!value) return {};
  if (typeof value === 'string') {
    try { return JSON.parse(value); } catch { return {}; }
  }
  return value as any;
}

function dateKey(value: string | Date) {
  const date = new Date(value);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function startOfToday() {
  const date = new Date();
  date.setHours(0, 0, 0, 0);
  return date;
}

function lastDays(days: number) {
  const today = startOfToday();
  return Array.from({ length: days }, (_, index) => {
    const date = new Date(today);
    date.setDate(today.getDate() - (days - 1 - index));
    return dateKey(date);
  });
}

function groupKey(row: HistoryRow) {
  if (row.generation_type === 'idea') return `idea:${row.batch_id || row.id}`;
  return `beat:${row.id}`;
}

function increment(map: Map<string, number>, key: string, amount = 1) {
  map.set(key, (map.get(key) || 0) + amount);
}

function topEntries(map: Map<string, number>, limit = 8) {
  return [...map.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([name, value]) => ({ name, value }));
}

function readCost(meta: any) {
  const cost = Number(meta?.estimatedCost?.total);
  return Number.isFinite(cost) && cost > 0 ? cost : 0;
}

router.get('/', async (_req, res, next) => {
  try {
    const pool = getPool();
    const today = startOfToday();
    const todayKey = dateKey(today);

    const [[userStats]] = await pool.query(
      `SELECT
        COUNT(*) AS totalUsers,
        SUM(created_at >= CURDATE()) AS newUsersToday,
        SUM(is_active = 1) AS activeUsers
       FROM users`,
    ) as any;

    const [rows] = await pool.query(
      `SELECT id, style, sub_style, model_name, generation_type, batch_id, composition_json, is_starred, created_at
       FROM generation_history
       ORDER BY created_at DESC
       LIMIT 5000`,
    ) as any;

    const groups = new Map<string, {
      key: string;
      style: string;
      subStyle: string;
      modelName: string;
      generationType: 'beat' | 'idea';
      createdAt: Date;
      tokens: number;
      estimatedCostCny: number;
      generationTimeMs: number;
      starred: boolean;
    }>();

    for (const row of rows as HistoryRow[]) {
      const key = groupKey(row);
      const plan = parsePlan(row.composition_json);
      const meta = plan?.generationMeta || {};
      const existing = groups.get(key);
      const createdAt = new Date(row.created_at);
      const group = existing || {
        key,
        style: row.style,
        subStyle: row.sub_style,
        modelName: row.model_name || 'Unknown',
        generationType: row.generation_type === 'idea' ? 'idea' : 'beat',
        createdAt,
        tokens: 0,
        estimatedCostCny: 0,
        generationTimeMs: 0,
        starred: false,
      };

      if (createdAt > group.createdAt) group.createdAt = createdAt;
      group.tokens = Math.max(group.tokens, Number(meta.tokensUsed) || 0);
      group.estimatedCostCny = Math.max(group.estimatedCostCny, readCost(meta));
      group.generationTimeMs = Math.max(group.generationTimeMs, Number(meta.generationTimeMs) || 0);
      group.starred = group.starred || row.is_starred === 1 || row.is_starred === true;
      groups.set(key, group);
    }

    const groupList = [...groups.values()];
    const todayGroups = groupList.filter(group => dateKey(group.createdAt) === todayKey);
    const dailyKeys = lastDays(14);
    const dailyMap = new Map(dailyKeys.map(key => [key, { date: key.slice(5), beat: 0, idea: 0, total: 0 }]));
    const styleMap = new Map<string, number>();
    const subStyleMap = new Map<string, number>();
    const modelTokenMap = new Map<string, number>();
    const modelCostMap = new Map<string, number>();
    const starStyleMap = new Map<string, number>();

    let totalTokens = 0;
    let totalEstimatedCostCny = 0;
    let totalGenerationTime = 0;
    let timedGenerationCount = 0;
    let starredGroups = 0;

    for (const group of groupList) {
      const key = dateKey(group.createdAt);
      const day = dailyMap.get(key);
      if (day) {
        day.total += 1;
        group.generationType === 'idea' ? day.idea += 1 : day.beat += 1;
      }

      increment(styleMap, group.style);
      increment(subStyleMap, group.subStyle);
      increment(modelTokenMap, group.modelName, group.tokens);
      increment(modelCostMap, group.modelName, group.estimatedCostCny);
      totalTokens += group.tokens;
      totalEstimatedCostCny += group.estimatedCostCny;
      if (group.generationTimeMs > 0) {
        totalGenerationTime += group.generationTimeMs;
        timedGenerationCount += 1;
      }
      if (group.starred) {
        starredGroups += 1;
        increment(starStyleMap, group.subStyle);
      }
    }

    res.json({
      summary: {
        totalUsers: Number(userStats?.totalUsers) || 0,
        newUsersToday: Number(userStats?.newUsersToday) || 0,
        activeUsers: Number(userStats?.activeUsers) || 0,
        totalGenerations: groupList.length,
        todayGenerations: todayGroups.length,
        todayBeatGenerations: todayGroups.filter(group => group.generationType === 'beat').length,
        todayIdeaGenerations: todayGroups.filter(group => group.generationType === 'idea').length,
        totalTokens,
        totalEstimatedCostCny,
        todayEstimatedCostCny: todayGroups.reduce((sum, group) => sum + group.estimatedCostCny, 0),
        averageGenerationTimeMs: timedGenerationCount ? Math.round(totalGenerationTime / timedGenerationCount) : 0,
        starredGroups,
        starRate: groupList.length ? starredGroups / groupList.length : 0,
      },
      dailyUsage: [...dailyMap.values()],
      topStyles: topEntries(styleMap),
      topSubStyles: topEntries(subStyleMap),
      modelTokenUsage: topEntries(modelTokenMap, 6),
      modelCostUsage: topEntries(modelCostMap, 6),
      starredSubStyles: topEntries(starStyleMap, 6),
    });
  } catch (error) {
    next(error);
  }
});

export default router;
