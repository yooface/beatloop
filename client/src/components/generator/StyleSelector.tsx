import { useMemo, useState } from 'react';
import { Icon } from '@iconify/react';
import type { StyleCategory, SubStyle, StyleCategoryGroup, SubStylePreset } from '../../types/composition';
import './StyleSelector.scss';

interface Props {
  categories: StyleCategoryGroup[];
  activeCategory: StyleCategory;
  onCategoryChange: (category: StyleCategory) => void;
  selectedSubStyle: SubStyle | null;
  onSubStyleSelect: (subStyle: SubStyle) => void;
}

interface StyleEntry {
  category: StyleCategoryGroup;
  preset: SubStylePreset;
}

interface FilterChip {
  id: string;
  label: string;
  keywords: string[];
}

const RECOMMENDED_IDS = [
  'cloud-rap',
  'nujabes-type',
  'lil-peep-type',
  'xxxtentacion-type',
  'pluggnb',
  'drill',
  'lofi-hiphop',
  'rage',
  'jersey-club-rap',
  'travis-scott-type',
];

const MOOD_FILTERS: FilterChip[] = [
  { id: 'dreamy', label: '梦幻', keywords: ['cloud', 'ambient', 'dream', 'airy', 'floating', '梦幻', '氛围', '空旷', 'pad'] },
  { id: 'dark', label: '阴暗', keywords: ['dark', 'horror', 'drill', 'phonk', 'memphis', '阴暗', '黑暗', '压迫', '恐怖'] },
  { id: 'sad', label: '伤感', keywords: ['emo', 'sad', 'peep', 'juice', 'xxxtentacion', 'guitar', 'melancholy', '伤感', '情绪'] },
  { id: 'retro', label: '复古', keywords: ['boom bap', 'jazz', 'lo-fi', 'sample', 'soul', 'nujabes', 'retro', '复古', '采样'] },
  { id: 'aggressive', label: '攻击性', keywords: ['rage', 'metal', 'hardcore', 'trap metal', 'aggressive', 'distortion', '攻击', '失真'] },
  { id: 'club', label: 'Club', keywords: ['jersey', 'garage', 'house', 'club', 'dembow', 'reggaeton', 'dance', '四拍'] },
  { id: 'experimental', label: '实验', keywords: ['abstract', 'experimental', 'hyperpop', 'glitch', 'texture', '实验', '碎片'] },
];

const SOUND_FILTERS: FilterChip[] = [
  { id: '808', label: '808', keywords: ['808', 'sub', 'low end', 'bass slide', '低频'] },
  { id: 'guitar', label: '吉他', keywords: ['guitar', 'nylon', 'electric guitar', '吉他'] },
  { id: 'rhodes', label: 'Rhodes', keywords: ['rhodes', 'electric piano', 'keys', '键盘'] },
  { id: 'sample', label: '采样', keywords: ['sample', 'sampling', 'soul', 'vinyl', 'chop', '采样'] },
  { id: 'heavy-drums', label: '鼓很重', keywords: ['kick', 'snare', 'hard', 'heavy', 'drum', '鼓', 'bounce'] },
  { id: 'melody-first', label: '旋律优先', keywords: ['melody', 'lead', 'hook', 'motif', '旋律', '主旋律'] },
  { id: 'pad', label: '氛围 Pad', keywords: ['pad', 'ambient', 'texture', 'atmosphere', '氛围'] },
  { id: 'club-drums', label: 'Club Drums', keywords: ['jersey', 'garage', 'house', 'dembow', 'offbeat', 'club'] },
];

function styleText(entry: StyleEntry) {
  const { preset, category } = entry;
  const guidance = (preset.instrumentGuidance || '').split(/avoid:/i)[0];
  return [
    preset.id,
    preset.name,
    preset.description,
    preset.parentStyle,
    category.name,
    ...(preset.keys || []),
    ...(preset.harmonicCharacter || []),
    ...(preset.melodicCharacter || []),
    ...(preset.bassCharacter || []),
    ...(preset.drumCharacter || []),
    ...(preset.productionNotes || []),
    guidance,
  ].join(' ').toLowerCase();
}

function compactVibe(preset: SubStylePreset) {
  const parts = [
    preset.melodicCharacter?.[0],
    preset.bassCharacter?.[0],
    preset.drumCharacter?.[0],
  ].filter(Boolean);
  return parts.join(' / ') || preset.description;
}

function tagsForPreset(preset: SubStylePreset) {
  const guidance = (preset.instrumentGuidance || '').split(/avoid:/i)[0];
  const text = [
    preset.name,
    preset.description,
    guidance,
    ...(preset.melodicCharacter || []),
    ...(preset.bassCharacter || []),
    ...(preset.drumCharacter || []),
  ].join(' ').toLowerCase();
  const tags: string[] = [];
  const push = (tag: string, patterns: string[]) => {
    if (tags.length < 4 && patterns.some(pattern => text.includes(pattern))) tags.push(tag);
  };

  push('808', ['808', 'sub']);
  push('guitar', ['guitar', '吉他']);
  push('Rhodes', ['rhodes', 'electric piano']);
  push('sample', ['sample', 'vinyl', '采样']);
  push('pad', ['pad', 'ambient', 'atmosphere']);
  push('bell', ['bell', 'pluck']);
  push('club', ['club', 'jersey', 'house', 'garage']);
  push('dark', ['dark', 'horror', '阴暗']);
  push('melody', ['melody', 'lead', 'hook', '旋律']);

  if (tags.length === 0) tags.push(preset.parentStyle);
  return tags.slice(0, 4);
}

export default function StyleSelector({
  categories,
  activeCategory,
  onCategoryChange,
  selectedSubStyle,
  onSubStyleSelect,
}: Props) {
  const [query, setQuery] = useState('');
  const [activeMood, setActiveMood] = useState<string | null>(null);
  const [activeSound, setActiveSound] = useState<string | null>(null);

  const entries = useMemo<StyleEntry[]>(() => (
    categories.flatMap(category => category.subStyles.map(preset => ({ category, preset })))
  ), [categories]);

  const activeCategoryGroup = categories.find(category => category.id === activeCategory) || categories[0];
  const normalizedQuery = query.trim().toLowerCase();
  const moodFilter = MOOD_FILTERS.find(filter => filter.id === activeMood) || null;
  const soundFilter = SOUND_FILTERS.find(filter => filter.id === activeSound) || null;
  const hasIntentFilter = Boolean(normalizedQuery || moodFilter || soundFilter);

  const recommended = useMemo(() => {
    const byId = new Map(entries.map(entry => [entry.preset.id, entry]));
    const picked = RECOMMENDED_IDS.map(id => byId.get(id)).filter(Boolean) as StyleEntry[];
    return picked.length >= 6 ? picked : entries.slice(0, 10);
  }, [entries]);

  const filteredEntries = useMemo(() => {
    return entries.filter(entry => {
      const haystack = styleText(entry);
      if (normalizedQuery && !haystack.includes(normalizedQuery)) return false;
      if (moodFilter && !moodFilter.keywords.some(keyword => haystack.includes(keyword.toLowerCase()))) return false;
      if (soundFilter && !soundFilter.keywords.some(keyword => haystack.includes(keyword.toLowerCase()))) return false;
      return true;
    });
  }, [entries, normalizedQuery, moodFilter, soundFilter]);

  const selectStyle = (entry: StyleEntry) => {
    onCategoryChange(entry.category.id);
    onSubStyleSelect(entry.preset.id);
  };

  const clearFilters = () => {
    setQuery('');
    setActiveMood(null);
    setActiveSound(null);
  };

  const renderCard = (entry: StyleEntry, compact = false) => {
    const { preset, category } = entry;
    const isSelected = selectedSubStyle === preset.id;

    return (
      <button
        key={preset.id}
        onClick={() => selectStyle(entry)}
        className={`style-selector__card ${compact ? 'style-selector__card--compact' : ''} ${isSelected ? 'style-selector__card--selected' : ''}`}
      >
        <div className="style-selector__card-top">
          <div>
            <div className={`style-selector__card-name ${isSelected ? 'style-selector__card-name--selected' : ''}`}>
              {preset.name}
            </div>
            <div className="style-selector__card-category">{category.name}</div>
          </div>
          {isSelected && <Icon icon="mdi:check-circle" className="style-selector__selected-icon" />}
        </div>

        <div className="style-selector__card-desc">{compact ? compactVibe(preset) : preset.description}</div>

        <div className="style-selector__tag-row">
          {tagsForPreset(preset).map(tag => <span key={tag}>{tag}</span>)}
        </div>

        <div className="style-selector__card-meta">
          <span>BPM {preset.bpm.default}</span>
          <span>{preset.keys.slice(0, 2).join(' / ')}</span>
        </div>
      </button>
    );
  };

  return (
    <div className="style-selector">
      <div className="style-selector__search">
        <Icon icon="mdi:magnify" />
        <input
          value={query}
          onChange={event => setQuery(event.target.value)}
          placeholder="搜索风格、艺人、氛围，比如 cloud、nujabes、emo、drill"
        />
        {(query || activeMood || activeSound) && (
          <button onClick={clearFilters} title="清空筛选">
            <Icon icon="mdi:close" />
          </button>
        )}
      </div>

      {!hasIntentFilter && (
        <section className="style-selector__section">
          <div className="style-selector__section-title">
            <span>推荐</span>
            <span>常用起点</span>
          </div>
          <div className="style-selector__featured-list">
            {recommended.slice(0, 8).map(entry => renderCard(entry, true))}
          </div>
        </section>
      )}

      <section className="style-selector__section">
        <div className="style-selector__section-title">
          <span>按氛围</span>
          <span>{activeMood ? '已筛选' : '选一个感觉'}</span>
        </div>
        <div className="style-selector__chip-row">
          {MOOD_FILTERS.map(filter => (
            <button
              key={filter.id}
              className={`style-selector__chip ${activeMood === filter.id ? 'style-selector__chip--active' : ''}`}
              onClick={() => setActiveMood(activeMood === filter.id ? null : filter.id)}
            >
              {filter.label}
            </button>
          ))}
        </div>
      </section>

      <section className="style-selector__section">
        <div className="style-selector__section-title">
          <span>按声音</span>
          <span>{activeSound ? '已筛选' : '选一个特征'}</span>
        </div>
        <div className="style-selector__chip-row">
          {SOUND_FILTERS.map(filter => (
            <button
              key={filter.id}
              className={`style-selector__chip ${activeSound === filter.id ? 'style-selector__chip--active' : ''}`}
              onClick={() => setActiveSound(activeSound === filter.id ? null : filter.id)}
            >
              {filter.label}
            </button>
          ))}
        </div>
      </section>

      {hasIntentFilter ? (
        <section className="style-selector__section style-selector__section--results">
          <div className="style-selector__section-title">
            <span>匹配结果</span>
            <span>{filteredEntries.length}</span>
          </div>
          <div className="style-selector__result-list">
            {filteredEntries.map(entry => renderCard(entry))}
            {filteredEntries.length === 0 && (
              <div className="style-selector__empty">没有找到匹配的风格，换个关键词或清空筛选试试</div>
            )}
          </div>
        </section>
      ) : (
        <section className="style-selector__section">
          <div className="style-selector__section-title">
            <span>全部风格</span>
            <span>{entries.length}</span>
          </div>
          <div className="style-selector__category-row">
            {categories.map(category => (
              <button
                key={category.id}
                className={`style-selector__category ${activeCategory === category.id ? 'style-selector__category--active' : ''}`}
                onClick={() => onCategoryChange(category.id)}
              >
                {category.name}
                <span>{category.subStyles.length}</span>
              </button>
            ))}
          </div>

          <div className="style-selector__result-list">
            {(activeCategoryGroup?.subStyles || []).map(preset => renderCard({ category: activeCategoryGroup, preset }))}
          </div>
        </section>
      )}
    </div>
  );
}
