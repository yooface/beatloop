import { useEffect, useMemo, useRef, useState } from 'react';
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
  subtitle?: string;
  icon: string;
  keywords: string[];
}

type BrowserView = 'recommended' | 'mood' | 'sound' | 'type' | 'all';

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
  { id: 'dreamy', label: '梦幻', subtitle: 'airy / cloud / ambient', icon: 'mdi:weather-night', keywords: ['cloud', 'ambient', 'dream', 'airy', 'floating', '梦幻', '氛围', '空旷', 'pad'] },
  { id: 'dark', label: '阴暗', subtitle: 'dark / drill / horror', icon: 'mdi:moon-waning-crescent', keywords: ['dark', 'horror', 'drill', 'phonk', 'memphis', '阴暗', '黑暗', '压迫', '恐怖'] },
  { id: 'sad', label: '伤感', subtitle: 'emo / guitar / melancholy', icon: 'mdi:heart-broken-outline', keywords: ['emo', 'sad', 'peep', 'juice', 'xxxtentacion', 'guitar', 'melancholy', '伤感', '情绪'] },
  { id: 'retro', label: '复古', subtitle: 'dusty / jazz / sample', icon: 'mdi:record-player', keywords: ['boom bap', 'jazz', 'lo-fi', 'sample', 'soul', 'nujabes', 'retro', '复古', '采样'] },
  { id: 'aggressive', label: '攻击性', subtitle: 'rage / metal / distortion', icon: 'mdi:flash-outline', keywords: ['rage', 'metal', 'hardcore', 'trap metal', 'aggressive', 'distortion', '攻击', '失真'] },
  { id: 'club', label: 'Club', subtitle: 'bounce / dance / dembow', icon: 'mdi:disc-player', keywords: ['jersey', 'garage', 'house', 'club', 'dembow', 'reggaeton', 'dance', '四拍'] },
  { id: 'experimental', label: '实验', subtitle: 'abstract / glitch / texture', icon: 'mdi:shape-outline', keywords: ['abstract', 'experimental', 'hyperpop', 'glitch', 'texture', '实验', '碎片'] },
];

const SOUND_FILTERS: FilterChip[] = [
  { id: '808', label: '808', subtitle: 'sub / slide / low end', icon: 'mdi:sine-wave', keywords: ['808', 'sub', 'low end', 'bass slide', '低频'] },
  { id: 'guitar', label: '吉他', subtitle: 'nylon / emo / riff', icon: 'mdi:guitar-acoustic', keywords: ['guitar', 'nylon', 'electric guitar', '吉他'] },
  { id: 'rhodes', label: 'Rhodes', subtitle: 'keys / warm chords', icon: 'mdi:piano', keywords: ['rhodes', 'electric piano', 'keys', '键盘'] },
  { id: 'sample', label: '采样', subtitle: 'soul / vinyl / chops', icon: 'mdi:waveform', keywords: ['sample', 'sampling', 'soul', 'vinyl', 'chop', '采样'] },
  { id: 'heavy-drums', label: '鼓很重', subtitle: 'hard kick / bounce', icon: 'game-icons:drum-kit', keywords: ['kick', 'snare', 'hard', 'heavy', 'drum', '鼓', 'bounce'] },
  { id: 'melody-first', label: '旋律优先', subtitle: 'lead / hook / motif', icon: 'mdi:music-note-eighth', keywords: ['melody', 'lead', 'hook', 'motif', '旋律', '主旋律'] },
  { id: 'pad', label: '氛围 Pad', subtitle: 'texture / atmosphere', icon: 'mdi:blur', keywords: ['pad', 'ambient', 'texture', 'atmosphere', '氛围'] },
  { id: 'club-drums', label: 'Club Drums', subtitle: 'jersey / garage / house', icon: 'mdi:metronome', keywords: ['jersey', 'garage', 'house', 'dembow', 'offbeat', 'club'] },
];

const VIEW_TABS: { id: BrowserView; label: string; icon: string }[] = [
  { id: 'recommended', label: '推荐', icon: 'mdi:star-outline' },
  { id: 'mood', label: '氛围', icon: 'mdi:palette-outline' },
  { id: 'sound', label: '声音', icon: 'mdi:tune-variant' },
  { id: 'type', label: 'Type Beat', icon: 'mdi:account-music-outline' },
  { id: 'all', label: '全部', icon: 'mdi:view-grid-outline' },
];

function guidanceWithoutAvoid(preset: SubStylePreset) {
  return (preset.instrumentGuidance || '').split(/avoid:/i)[0];
}

function styleText(entry: StyleEntry) {
  const { preset, category } = entry;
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
    ...(preset.displayTags || []),
    ...(preset.moodTags || []),
    ...(preset.soundTags || []),
    ...(preset.searchAliases || []),
    guidanceWithoutAvoid(preset),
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
  if (preset.displayTags?.length) return preset.displayTags.slice(0, 4);

  const text = [
    preset.name,
    preset.description,
    guidanceWithoutAvoid(preset),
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

function matchesFilter(entry: StyleEntry, filter: FilterChip | null) {
  if (!filter) return true;
  const configuredTags = filter.id in MOOD_FILTERS_BY_ID
    ? entry.preset.moodTags
    : entry.preset.soundTags;
  if (configuredTags?.length) return configuredTags.includes(filter.id);

  const text = styleText(entry);
  return filter.keywords.some(keyword => text.includes(keyword.toLowerCase()));
}

const MOOD_FILTERS_BY_ID = Object.fromEntries(MOOD_FILTERS.map(filter => [filter.id, filter]));

export default function StyleSelector({
  categories,
  activeCategory,
  onCategoryChange,
  selectedSubStyle,
  onSubStyleSelect,
}: Props) {
  const [browserOpen, setBrowserOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [view, setView] = useState<BrowserView>('recommended');
  const [activeMood, setActiveMood] = useState<string | null>(null);
  const [activeSound, setActiveSound] = useState<string | null>(null);
  const searchRef = useRef<HTMLInputElement | null>(null);

  const entries = useMemo<StyleEntry[]>(() => (
    categories.flatMap(category => category.subStyles.map(preset => ({ category, preset })))
  ), [categories]);

  const selectedEntry = useMemo(() => (
    entries.find(entry => entry.preset.id === selectedSubStyle) || null
  ), [entries, selectedSubStyle]);

  const activeCategoryGroup = categories.find(category => category.id === activeCategory) || categories[0];
  const moodFilter = MOOD_FILTERS.find(filter => filter.id === activeMood) || null;
  const soundFilter = SOUND_FILTERS.find(filter => filter.id === activeSound) || null;
  const normalizedQuery = query.trim().toLowerCase();

  const recommended = useMemo(() => {
    const featured = entries
      .filter(entry => entry.preset.isFeatured)
      .sort((a, b) => (a.preset.featuredOrder || 0) - (b.preset.featuredOrder || 0));
    if (featured.length > 0) return featured;

    const byId = new Map(entries.map(entry => [entry.preset.id, entry]));
    const picked = RECOMMENDED_IDS.map(id => byId.get(id)).filter(Boolean) as StyleEntry[];
    return picked.length >= 6 ? picked : entries.slice(0, 10);
  }, [entries]);

  const typeBeatEntries = useMemo(() => (
    entries.filter(entry => entry.category.id === 'type-beat' || entry.preset.id.includes('-type'))
  ), [entries]);

  const searchResults = useMemo(() => {
    if (!normalizedQuery) return [];
    return entries.filter(entry => styleText(entry).includes(normalizedQuery));
  }, [entries, normalizedQuery]);

  const moodResults = useMemo(() => (
    entries.filter(entry => matchesFilter(entry, moodFilter))
  ), [entries, moodFilter]);

  const soundResults = useMemo(() => (
    entries.filter(entry => matchesFilter(entry, soundFilter))
  ), [entries, soundFilter]);

  useEffect(() => {
    if (!browserOpen) return;
    const timer = window.setTimeout(() => searchRef.current?.focus(), 60);
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setBrowserOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [browserOpen]);

  const selectStyle = (entry: StyleEntry) => {
    onCategoryChange(entry.category.id);
    onSubStyleSelect(entry.preset.id);
    setBrowserOpen(false);
  };

  const openBrowser = (nextView: BrowserView = 'recommended') => {
    setView(nextView);
    setBrowserOpen(true);
  };

  const clearSearch = () => {
    setQuery('');
    searchRef.current?.focus();
  };

  const renderCard = (entry: StyleEntry, variant: 'grid' | 'list' = 'grid') => {
    const { preset, category } = entry;
    const isSelected = selectedSubStyle === preset.id;

    return (
      <button
        key={preset.id}
        onClick={() => selectStyle(entry)}
        className={`style-browser__card style-browser__card--${variant} ${isSelected ? 'style-browser__card--selected' : ''}`}
      >
        <div className="style-browser__card-head">
          <div>
            <div className="style-browser__card-name">{preset.name}</div>
            <div className="style-browser__card-category">{category.name}</div>
          </div>
          {isSelected && <Icon icon="mdi:check-circle" className="style-browser__selected-icon" />}
        </div>
        <div className="style-browser__card-desc">{preset.cardDescription || (variant === 'list' ? compactVibe(preset) : preset.description)}</div>
        <div className="style-browser__tag-row">
          {tagsForPreset(preset).map(tag => <span key={tag}>{tag}</span>)}
        </div>
        <div className="style-browser__card-meta">
          <span>BPM {preset.bpm.default}</span>
          <span>{preset.keys.slice(0, 2).join(' / ')}</span>
        </div>
      </button>
    );
  };

  const renderResults = (title: string, subtitle: string, list: StyleEntry[], variant: 'grid' | 'list' = 'grid') => (
    <section className="style-browser__result-section">
      <div className="style-browser__section-heading">
        <div>
          <h3>{title}</h3>
          <p>{subtitle}</p>
        </div>
        <span>{list.length}</span>
      </div>
      {list.length > 0 ? (
        <div className={`style-browser__grid style-browser__grid--${variant}`}>
          {list.map(entry => renderCard(entry, variant))}
        </div>
      ) : (
        <div className="style-browser__empty">没有找到匹配的风格，换个关键词试试</div>
      )}
    </section>
  );

  return (
    <>
      <div className="style-selector">
        <div className="style-selector__label">风格</div>

        <button className="style-selector__current" onClick={() => openBrowser('recommended')}>
          {selectedEntry ? (
            <>
              <div className="style-selector__current-top">
                <span>{selectedEntry.preset.name}</span>
                <Icon icon="mdi:chevron-right" />
              </div>
              <p>{selectedEntry.preset.description}</p>
              <div className="style-selector__mini-tags">
                {tagsForPreset(selectedEntry.preset).slice(0, 3).map(tag => <span key={tag}>{tag}</span>)}
              </div>
            </>
          ) : (
            <>
              <div className="style-selector__current-top">
                <span>选择风格</span>
                <Icon icon="mdi:chevron-right" />
              </div>
              <p>搜索艺人、氛围或声音特征，找到这次 Beat 的方向。</p>
            </>
          )}
        </button>

        <button className="style-selector__open-button" onClick={() => openBrowser('recommended')}>
          <Icon icon="mdi:magnify" />
          浏览 / 搜索风格
        </button>

        <div className="style-selector__quick">
          <div className="style-selector__quick-title">
            <span>快速开始</span>
            <button onClick={() => openBrowser('type')}>Type Beat</button>
          </div>
          <div className="style-selector__quick-list">
            {recommended.slice(0, 5).map(entry => (
              <button
                key={entry.preset.id}
                className={selectedSubStyle === entry.preset.id ? 'style-selector__quick-item style-selector__quick-item--selected' : 'style-selector__quick-item'}
                onClick={() => selectStyle(entry)}
              >
                <span>{entry.preset.name}</span>
                <small>{entry.category.name}</small>
              </button>
            ))}
          </div>
        </div>
      </div>

      {browserOpen && (
        <div className="style-browser" role="dialog" aria-modal="true" aria-label="选择风格">
          <div className="style-browser__backdrop" onClick={() => setBrowserOpen(false)} />
          <div className="style-browser__panel">
            <div className="style-browser__header">
              <div>
                <h2>选择风格</h2>
                <p>像选 preset 一样选 vibe：搜索、按氛围浏览，或者直接找 type beat。</p>
              </div>
              <button className="style-browser__close" onClick={() => setBrowserOpen(false)} title="关闭">
                <Icon icon="mdi:close" />
              </button>
            </div>

            <div className="style-browser__search">
              <Icon icon="mdi:magnify" />
              <input
                ref={searchRef}
                value={query}
                onChange={event => setQuery(event.target.value)}
                placeholder="搜索：nujabes、sad guitar、dark 808、club、cloud..."
              />
              {query && (
                <button onClick={clearSearch} title="清空搜索">
                  <Icon icon="mdi:close" />
                </button>
              )}
            </div>

            <div
              className={`style-browser__body ${normalizedQuery ? 'style-browser__body--searching' : ''}`}
              style={normalizedQuery ? { gridTemplateColumns: 'minmax(0, 1fr)' } : undefined}
            >
              {!normalizedQuery && (
                <nav className="style-browser__nav" aria-label="风格浏览方式">
                  {VIEW_TABS.map(tab => (
                    <button
                      key={tab.id}
                      className={view === tab.id ? 'style-browser__nav-item style-browser__nav-item--active' : 'style-browser__nav-item'}
                      onClick={() => setView(tab.id)}
                    >
                      <Icon icon={tab.icon} />
                      <span>{tab.label}</span>
                    </button>
                  ))}
                </nav>
              )}

              <div
                className={`style-browser__content ${normalizedQuery ? 'style-browser__content--searching' : ''}`}
                style={normalizedQuery ? { gridColumn: '1 / -1', width: '100%' } : undefined}
              >
                {normalizedQuery && renderResults('搜索结果', `关键词：${query}`, searchResults)}

                {!normalizedQuery && view === 'recommended' && (
                  <>
                    {renderResults('推荐起点', '适合快速试音色和验证生成质量', recommended)}
                    {renderResults('最近流行的 Type Beat 方向', '更贴近艺人/制作人语境', typeBeatEntries.slice(0, 6), 'list')}
                  </>
                )}

                {!normalizedQuery && view === 'mood' && (
                  <>
                    <section className="style-browser__filter-board">
                      <div className="style-browser__section-heading">
                        <div>
                          <h3>Mood Board</h3>
                          <p>先选感觉，再挑具体风格。</p>
                        </div>
                      </div>
                      <div className="style-browser__filter-grid">
                        {MOOD_FILTERS.map(filter => (
                          <button
                            key={filter.id}
                            className={activeMood === filter.id ? 'style-browser__filter-tile style-browser__filter-tile--active' : 'style-browser__filter-tile'}
                            onClick={() => setActiveMood(activeMood === filter.id ? null : filter.id)}
                          >
                            <Icon icon={filter.icon} />
                            <span>{filter.label}</span>
                            <small>{filter.subtitle}</small>
                          </button>
                        ))}
                      </div>
                    </section>
                    {renderResults(activeMood ? `${moodFilter?.label} 风格` : '全部氛围结果', activeMood ? moodFilter?.subtitle || '' : '选择一个氛围可缩小结果', moodResults)}
                  </>
                )}

                {!normalizedQuery && view === 'sound' && (
                  <>
                    <section className="style-browser__filter-board">
                      <div className="style-browser__section-heading">
                        <div>
                          <h3>声音特征</h3>
                          <p>按乐器、低频、鼓组或质感来找。</p>
                        </div>
                      </div>
                      <div className="style-browser__filter-grid">
                        {SOUND_FILTERS.map(filter => (
                          <button
                            key={filter.id}
                            className={activeSound === filter.id ? 'style-browser__filter-tile style-browser__filter-tile--active' : 'style-browser__filter-tile'}
                            onClick={() => setActiveSound(activeSound === filter.id ? null : filter.id)}
                          >
                            <Icon icon={filter.icon} />
                            <span>{filter.label}</span>
                            <small>{filter.subtitle}</small>
                          </button>
                        ))}
                      </div>
                    </section>
                    {renderResults(activeSound ? `${soundFilter?.label} 相关风格` : '全部声音结果', activeSound ? soundFilter?.subtitle || '' : '选择一个声音特征可缩小结果', soundResults)}
                  </>
                )}

                {!normalizedQuery && view === 'type' && (
                  renderResults('Type Beat', '按艺人或制作人语境快速选择', typeBeatEntries)
                )}

                {!normalizedQuery && view === 'all' && (
                  <>
                    <section className="style-browser__category-board">
                      <div className="style-browser__section-heading">
                        <div>
                          <h3>全部分类</h3>
                          <p>保留传统分类入口，但不再作为主路径。</p>
                        </div>
                      </div>
                      <div className="style-browser__category-grid">
                        {categories.map(category => (
                          <button
                            key={category.id}
                            className={activeCategory === category.id ? 'style-browser__category-tile style-browser__category-tile--active' : 'style-browser__category-tile'}
                            onClick={() => onCategoryChange(category.id)}
                          >
                            <span>{category.name}</span>
                            <small>{category.subStyles.length} styles</small>
                          </button>
                        ))}
                      </div>
                    </section>
                    {activeCategoryGroup && renderResults(activeCategoryGroup.name, activeCategoryGroup.description || '当前分类下的风格', activeCategoryGroup.subStyles.map(preset => ({ category: activeCategoryGroup, preset })))}
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
