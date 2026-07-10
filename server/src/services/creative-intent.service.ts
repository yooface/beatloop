import type { CompositionPlan, CompositionTrack, CreativeIntent, GMInstrumentPool, GMInstrumentPoolItem } from '../types/composition';

const CREATIVE_MOODS = [
  'dark', 'melancholic', 'luxurious', 'aggressive', 'warm', 'ethereal',
  'dreamy', 'gritty', 'nostalgic', 'chill', 'tense', 'uplifting',
] as const;
const MELODY_DENSITIES = ['sparse', 'balanced', 'dense'] as const;
const CREATIVE_SPACES = ['open', 'balanced', 'tight'] as const;

const MAX_MOODS = 3;
const MAX_INSTRUMENTS_PER_LIST = 6;
const MAX_INSTRUMENT_NAME_LENGTH = 64;

const DRUM_TYPES = new Set([
  'kick', '808', 'snare', 'clap', 'hihat', 'percussion', 'drumKit',
  'oh', 'crash', 'cowbell', 'tom', 'ride', 'rimshot', 'tambourine', 'shaker', 'perc',
]);

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function validateOptionalEnum(
  value: unknown,
  field: string,
  allowed: readonly string[],
  errors: string[],
): void {
  if (value === undefined) return;
  if (typeof value !== 'string' || !allowed.includes(value)) {
    errors.push(`${field} must be one of: ${allowed.join(', ')}`);
  }
}

function validateOptionalEnumList(
  value: unknown,
  field: string,
  allowed: readonly string[],
  maxLength: number,
  errors: string[],
): void {
  if (value === undefined) return;
  if (!Array.isArray(value) || value.length === 0 || value.length > maxLength) {
    errors.push(`${field} must be an array with 1-${maxLength} items`);
    return;
  }

  if (value.some(item => typeof item !== 'string' || !allowed.includes(item))) {
    errors.push(`${field} contains unsupported values; allowed: ${allowed.join(', ')}`);
    return;
  }

  if (new Set(value).size !== value.length) {
    errors.push(`${field} must not contain duplicates`);
  }
}

function validateInstrumentList(value: unknown, field: string, errors: string[]): void {
  if (value === undefined) return;
  if (!Array.isArray(value) || value.length === 0 || value.length > MAX_INSTRUMENTS_PER_LIST) {
    errors.push(`${field} must be an array with 1-${MAX_INSTRUMENTS_PER_LIST} items`);
    return;
  }

  if (value.some(item => typeof item !== 'string' || /[\r\n\u0000]/.test(item))) {
    errors.push(`${field} items must be single-line instrument names`);
    return;
  }

  const normalized = value.map(item => (
    item.trim().replace(/\s+/g, ' ')
  ));
  if (normalized.some(name => (
    !name
    || name.length > MAX_INSTRUMENT_NAME_LENGTH
  ))) {
    errors.push(`${field} items must be non-empty instrument names up to ${MAX_INSTRUMENT_NAME_LENGTH} characters`);
    return;
  }

  const normalizedIds = normalized.map(name => name.toLocaleLowerCase());
  if (new Set(normalizedIds).size !== normalizedIds.length) {
    errors.push(`${field} must not contain duplicate instrument names`);
  }
}

/** 验证所有入口共用的创作意图，避免完整 Beat 与 MIDI Ideas 两条链路漂移。 */
export function validateCreativeIntent(value: unknown): string[] {
  const errors: string[] = [];
  if (value === undefined) return errors;
  if (!isPlainObject(value)) return ['creativeIntent must be an object'];

  validateOptionalEnumList(value.moods, 'creativeIntent.moods', CREATIVE_MOODS, MAX_MOODS, errors);
  validateOptionalEnum(value.melodyDensity, 'creativeIntent.melodyDensity', MELODY_DENSITIES, errors);
  validateOptionalEnum(value.space, 'creativeIntent.space', CREATIVE_SPACES, errors);
  validateInstrumentList(value.preferredInstruments, 'creativeIntent.preferredInstruments', errors);
  validateInstrumentList(value.excludedInstruments, 'creativeIntent.excludedInstruments', errors);

  return errors;
}

export function normalizeInstrumentNames(names?: string[]): string[] {
  if (!names) return [];

  const seen = new Set<string>();
  return names.reduce<string[]>((result, name) => {
    if (typeof name !== 'string') return result;
    const normalized = name.trim().replace(/\s+/g, ' ');
    const id = normalized.toLocaleLowerCase();
    if (normalized && !seen.has(id)) {
      seen.add(id);
      result.push(normalized);
    }
    return result;
  }, []);
}

const INSTRUMENT_ALIASES: Record<string, string[]> = {
  rhodes: ['rhodes', 'electric piano', 'electric piano 2', '电钢琴', '罗德'],
  wurlitzer: ['wurlitzer', 'electric piano 1', '电钢琴'],
  piano: ['piano', '钢琴'],
  keys: ['keys', 'keyboard', '键盘'],
  bell: ['bell', 'glock', 'glockenspiel', 'celesta', 'music box', '钟', '铃', '八音盒'],
  bells: ['bell', 'glock', 'glockenspiel', 'celesta', 'music box', '钟', '铃', '八音盒'],
  pluck: ['pluck', 'plucked', 'guitar', 'nylon', 'steel acoustic', 'muted electric', 'marimba', 'dulcimer', 'celesta', '拨弦'],
  flute: ['flute', 'pan flute', 'shakuhachi', '长笛', '排箫', '尺八'],
  guitar: ['guitar', 'nylon', 'steel acoustic', 'electric guitar', '吉他'],
  pad: ['pad', 'synth pad', '氛围铺底'],
  strings: ['strings', 'string ensemble', '弦乐'],
  choir: ['choir', 'voice', '合唱', '人声'],
  lead: ['lead', 'synth lead', '主音'],
  'synth lead': ['lead', 'synth lead', 'square', 'sawtooth', 'calliope', 'charang', '合成器主音'],
  organ: ['organ', '风琴'],
  brass: ['brass', 'trumpet', 'horn', '铜管'],
  bass: ['bass', 'sub bass', '808', '贝斯'],
  '808 bass': ['808', '808-style', 'synth bass 3', 'sub bass', 'bass', '贝斯'],
  'synth bass': ['synth bass', 'sub bass', '808-style', 'bass', '合成器贝斯'],
  'drum kit': ['drum kit', 'drums', 'drum', 'kit', '鼓组'],
  percussion: ['percussion', 'perc', 'shaker', 'tambourine', '打击乐'],
};

export interface CreativeInstrumentChoice {
  program: number;
  programName: string;
  family: string;
}

// 面板中的乐器取向需要能落到确定的 GM 音色，不能只作为一段软提示。
const CREATIVE_INSTRUMENT_CHOICES: Record<string, CreativeInstrumentChoice> = {
  rhodes: { program: 5, programName: 'Electric Piano 2', family: 'keys' },
  piano: { program: 0, programName: 'Acoustic Grand Piano', family: 'keys' },
  guitar: { program: 27, programName: 'Electric Guitar (clean)', family: 'guitar' },
  bells: { program: 10, programName: 'Music Box', family: 'bell' },
  pluck: { program: 45, programName: 'Pizzicato Strings', family: 'pluck' },
  pad: { program: 89, programName: 'Pad 2 (warm)', family: 'pad' },
  strings: { program: 48, programName: 'String Ensemble 1', family: 'strings' },
  choir: { program: 52, programName: 'Choir Aahs', family: 'choir' },
  organ: { program: 16, programName: 'Drawbar Organ', family: 'organ' },
  flute: { program: 73, programName: 'Flute', family: 'winds' },
  'synth lead': { program: 81, programName: 'Lead 2 Sawtooth', family: 'lead' },
  brass: { program: 56, programName: 'Trumpet', family: 'brass' },
  'synth bass': { program: 38, programName: 'Synth Bass 1', family: 'bass' },
  percussion: { program: 12, programName: 'Marimba', family: 'percussion' },
};

// 用户排除某个风格窄池的全部音色时，仍需给模型提供少量、未被排除的
// 合法候选；否则“只能从候选池选择”的 Prompt 会变成无解约束。
const SAFE_FALLBACK_POOL: GMInstrumentPool = {
  primary: [
    { program: 5, programName: 'Electric Piano 2', family: 'keys', weight: 50, hint: 'neutral fallback keys' },
    { program: 73, programName: 'Flute', family: 'winds', weight: 46, hint: 'neutral fallback lead' },
    { program: 81, programName: 'Lead 2 Sawtooth', family: 'lead', weight: 42, hint: 'neutral fallback synth lead' },
  ],
  harmony: [
    { program: 5, programName: 'Electric Piano 2', family: 'keys', weight: 50, hint: 'neutral fallback harmony' },
    { program: 27, programName: 'Electric Guitar (clean)', family: 'guitar', weight: 44, hint: 'neutral fallback harmony' },
    { program: 48, programName: 'String Ensemble 1', family: 'strings', weight: 40, hint: 'neutral fallback harmony' },
  ],
  texture: [
    { program: 89, programName: 'Pad 2 (warm)', family: 'pad', weight: 44, hint: 'neutral fallback texture' },
    { program: 50, programName: 'Synth Strings 1', family: 'strings', weight: 40, hint: 'neutral fallback texture' },
    { program: 99, programName: 'FX 4 (atmosphere)', family: 'fx', weight: 36, hint: 'neutral fallback texture' },
  ],
};

function normalizeInstrumentId(name: string): string {
  return name.toLocaleLowerCase().trim().replace(/\s+/g, ' ');
}

function candidateSearchText(item: GMInstrumentPoolItem): string {
  return normalizeInstrumentId([item.programName, item.family, item.hint].filter(Boolean).join(' '));
}

/**
 * 将用户的泛称（如 Rhodes、Bell、钢琴）和候选音色名称做保守匹配。
 * 这只用于偏好排序与排除，最终仍受风格池与 GM 可用音色约束。
 */
export function instrumentMatchesName(item: GMInstrumentPoolItem, requestedName: string): boolean {
  const requested = normalizeInstrumentId(requestedName);
  if (!requested) return false;
  const searchText = candidateSearchText(item);
  const aliases = [requested, ...(INSTRUMENT_ALIASES[requested] || [])]
    .map(normalizeInstrumentId)
    .filter(Boolean);
  return aliases.some(alias => searchText.includes(alias));
}

function choiceMatchesInstrument(choice: CreativeInstrumentChoice, requestedName: string): boolean {
  return instrumentMatchesName({ ...choice, weight: 1 }, requestedName);
}

export function isCreativeInstrumentExcluded(
  instrument: Pick<CreativeInstrumentChoice, 'programName' | 'family'>,
  intent?: CreativeIntent,
): boolean {
  return normalizeInstrumentNames(intent?.excludedInstruments)
    .some(name => choiceMatchesInstrument({ program: 0, ...instrument }, name));
}

export function resolvePreferredInstrumentChoice(intent?: CreativeIntent, index = 0): CreativeInstrumentChoice | undefined {
  const excluded = normalizeInstrumentNames(intent?.excludedInstruments);
  const choices = normalizeInstrumentNames(intent?.preferredInstruments)
    .filter(name => !excluded.some(excludedName => normalizeInstrumentId(excludedName) === normalizeInstrumentId(name)))
    .map(name => CREATIVE_INSTRUMENT_CHOICES[normalizeInstrumentId(name)])
    .filter((choice): choice is CreativeInstrumentChoice => Boolean(choice));
  return choices.length > 0 ? choices[index % choices.length] : undefined;
}

export function resolveFallbackInstrumentChoice(intent?: CreativeIntent): CreativeInstrumentChoice {
  const fallback = Object.values(CREATIVE_INSTRUMENT_CHOICES)
    .find(choice => !isCreativeInstrumentExcluded(choice, intent));
  return fallback || CREATIVE_INSTRUMENT_CHOICES.rhodes;
}

function applyChoiceToTrack(track: CompositionTrack, choice: CreativeInstrumentChoice): void {
  track.program = choice.program;
  track.programName = choice.programName;
  track.instrument = { ...(track.instrument || { name: choice.programName }), ...choice, name: choice.programName };
  const description = track.name.includes(' - ') ? track.name.slice(track.name.indexOf(' - ') + 3) : track.name;
  track.name = `${choice.programName} - ${description}`;
}

/**
 * 最终输出前的保护层：偏好必须体现在至少一条主旋律/和声轨上，排除项不得漏出。
 */
export function enforceCreativeInstrumentIntent(plan: CompositionPlan, intent?: CreativeIntent): CompositionPlan {
  if (!intent) return plan;

  const melodicTracks = (plan.tracks || []).filter(track => !DRUM_TYPES.has(track.type));
  for (const track of melodicTracks) {
    const programName = track.programName || track.instrument?.programName || track.instrument?.name || track.name;
    const family = track.instrument?.family || '';
    if (isCreativeInstrumentExcluded({ programName, family }, intent)) {
      applyChoiceToTrack(track, resolveFallbackInstrumentChoice(intent));
    }
  }

  const preferredChoice = resolvePreferredInstrumentChoice(intent);
  if (!preferredChoice || melodicTracks.length === 0) return plan;

  const hasPreferredTrack = melodicTracks.some(track => choiceMatchesInstrument(
    { program: track.program ?? track.instrument?.program ?? 0, programName: track.programName || track.instrument?.programName || track.name, family: track.instrument?.family || '' },
    preferredChoice.programName,
  ));
  if (hasPreferredTrack) return plan;

  const primaryTrack = melodicTracks.find(track => track.importance === 'primary') || melodicTracks[0];
  applyChoiceToTrack(primaryTrack, preferredChoice);
  return plan;
}

/**
 * 在 LLM 之前把排除项从候选池中移除，并明显提高偏好项权重。
 * 这样创作意图不只停留在文字 Prompt 层。
 */
export function applyCreativeIntentToInstrumentPool(
  pool: GMInstrumentPool,
  intent?: CreativeIntent,
  fallbackPool?: GMInstrumentPool,
): GMInstrumentPool {
  if (!intent) return pool;

  const excluded = normalizeInstrumentNames(intent.excludedInstruments);
  const excludedIds = new Set(excluded.map(normalizeInstrumentId));
  const preferred = normalizeInstrumentNames(intent.preferredInstruments)
    .filter(name => !excludedIds.has(normalizeInstrumentId(name)));

  const applyToItems = (
    items: GMInstrumentPoolItem[],
    fallbackItems: GMInstrumentPoolItem[] = [],
  ): GMInstrumentPoolItem[] => {
    const allowed = items.filter(item => !excluded.some(name => instrumentMatchesName(item, name)));
    // 一个风格的窄池可能被用户的 6 个排除项完全覆盖。此时从通用池中
    // 选择仍未被排除的项目，避免向模型发送空候选，同时不重新引入排除音色。
    const source = allowed.length > 0
      ? allowed
      : fallbackItems.filter(item => !excluded.some(name => instrumentMatchesName(item, name)));

    return source.map(item => {
      const isPreferred = preferred.some(name => instrumentMatchesName(item, name));
      return {
        ...item,
        // 保留原本风格权重，同时让用户偏好足以在采样/排序中稳定胜出。
        weight: Math.min(300, Math.max(1, item.weight || 1) + (isPreferred ? 180 : 0)),
      };
    });
  };

  return {
    primary: applyToItems(pool.primary, fallbackPool?.primary || SAFE_FALLBACK_POOL.primary),
    harmony: applyToItems(pool.harmony, fallbackPool?.harmony || SAFE_FALLBACK_POOL.harmony),
    texture: applyToItems(pool.texture, fallbackPool?.texture || SAFE_FALLBACK_POOL.texture),
  };
}

/** 将创作意图翻译为模型可执行的作曲约束。 */
export function buildCreativeIntentPrompt(intent?: CreativeIntent): string {
  if (!intent) return '';

  const moodInstructions: Record<NonNullable<CreativeIntent['moods']>[number], string> = {
    dark: 'Favor minor/modal tension, lower registers, restrained brightness, and controlled dissonance. Avoid cheerful or overly glossy resolutions.',
    melancholic: 'Favor reflective minor phrasing, descending contours, and vulnerable sustained tones. Keep the hook emotional rather than dramatic or cinematic.',
    luxurious: 'Use polished, rich-but-controlled voicings, confident melodic contours, and premium-sounding texture. Keep the arrangement refined rather than lo-fi or rough.',
    aggressive: 'Use hard rhythmic accents, assertive staccato phrasing, tense intervals, and strong kick/low-end contrast. Avoid soft drifting lead phrasing.',
    warm: 'Favor mellow timbres, rounded velocities, consonant color tones, and human phrasing. Avoid harsh leads and brittle high-frequency ornamentation.',
    ethereal: 'Favor airy pads or textures, floating upper-register details, longer tails, and simple spacious motifs. Avoid dense dry melodic percussion.',
    dreamy: 'Favor soft color tones, gently repeating motifs, blurred harmonic edges, and an unhurried floating contour.',
    gritty: 'Favor raw sample-like phrasing, dry transients, imperfect repetition, and midrange character. Avoid glossy pads and overly clean pop contours.',
    nostalgic: 'Favor familiar melodic cells, warm keys or guitar colors, gentle imperfections, and simple resolving phrases with memory-like repetition.',
    chill: 'Favor laid-back phrasing, relaxed syncopation, compact note choices, and no unnecessary melodic urgency.',
    tense: 'Favor unresolved scale degrees, clipped rests, dark register contrast, and controlled anticipation before phrase landings.',
    uplifting: 'Favor open intervals, rising contours, brighter chord colors, and an optimistic but still hip-hop-compatible hook.',
  };
  const melodyDensityInstructions: Record<NonNullable<CreativeIntent['melodyDensity']>, string> = {
    sparse: 'Target roughly 2-4 melodic onset positions per bar in the primary pitched motif (count onset positions, not stacked chord tones). Make rests and repeated hooks intentional.',
    balanced: 'Target roughly 4-8 melodic onset positions per bar in the primary pitched motif, with a clear repeatable hook and room for support layers.',
    dense: 'Target roughly 8-14 melodic onset positions per bar in the primary pitched motif. Use rhythmic detail and variation, but preserve a recognizable hook and clear register hierarchy.',
  };
  const spaceInstructions: Record<NonNullable<CreativeIntent['space']>, string> = {
    open: 'Leave substantial silence between phrases: generally let only one primary melodic register speak at a time, use decays instead of constant new notes, and keep counter layers sparse.',
    balanced: 'Alternate active phrases with rests and use support layers selectively. Do not keep every register occupied at the same time.',
    tight: 'Increase rhythmic interaction and layer overlap, but still protect the kick/808 pocket and prevent continuous full-register stacking.',
  };
  const excludedInstruments = normalizeInstrumentNames(intent.excludedInstruments);
  const excludedIds = new Set(excludedInstruments.map(normalizeInstrumentId));
  const preferredInstruments = normalizeInstrumentNames(intent.preferredInstruments)
    .filter(name => !excludedIds.has(normalizeInstrumentId(name)));
  const conflictingInstruments = normalizeInstrumentNames(intent.preferredInstruments)
    .filter(name => excludedIds.has(normalizeInstrumentId(name)));

  const lines = ['\n\n## Creative Intent (High Priority)'];
  lines.push('Apply every selected direction as concrete composition and orchestration decisions. When directions compete, preserve exclusions first, then use the smallest coherent instrument set.');

  if (intent.moods?.length) {
    lines.push(`Mood palette: ${intent.moods.join(', ')}. Combine these selected moods into one coherent palette:`);
    for (const mood of intent.moods) lines.push(`- ${mood}: ${moodInstructions[mood]}`);
  }
  if (intent.melodyDensity) lines.push(`Melody density (${intent.melodyDensity}): ${melodyDensityInstructions[intent.melodyDensity]}`);
  if (intent.space) lines.push(`Space (${intent.space}): ${spaceInstructions[intent.space]}`);

  if (preferredInstruments.length) {
    lines.push(`Preferred core instruments: ${JSON.stringify(preferredInstruments)}. At least one preferred choice MUST become the named primary melodic/harmonic instrument. Use additional choices only when they fit the requested style, are present in the supplied candidate pool, and do not conflict with an exclusion.`);
  }
  if (excludedInstruments.length) {
    lines.push(`Excluded instruments: ${JSON.stringify(excludedInstruments)}. Exclusions are absolute and take priority over preferences, style suggestions, and reference examples. Do not create a track, instrument name, program choice, or obvious sound substitute for an excluded item; choose a different compatible sound instead.`);
  }
  if (conflictingInstruments.length) {
    lines.push(`The following instruments appear in both preference and exclusion lists: ${JSON.stringify(conflictingInstruments)}. Treat them only as excluded.`);
  }

  return lines.join('\n');
}
