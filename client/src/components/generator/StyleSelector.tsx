import { useEffect, useMemo, useRef, useState } from 'react';
import { Icon } from '@iconify/react';
import Fuse from 'fuse.js';
import { fetchDiscoveryTags } from '../../services/api-client';
import type { DiscoveryTag, StyleCategory, StyleCategoryGroup, SubStyle, SubStylePreset } from '../../types/composition';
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

type BrowserView = 'recommended' | 'mood' | 'sound' | 'type' | 'all';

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

function normalizeSearchText(value: string) {
  return value
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '');
}

function compactSearchText(value: string) {
  return normalizeSearchText(value).replace(/[^a-z0-9\u4e00-\u9fa5]/g, '');
}

function styleSearchFields(entry: StyleEntry) {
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
  ];
}

function matchesSearch(entry: StyleEntry, query: string) {
  const normalizedQuery = normalizeSearchText(query.trim());
  const compactQuery = compactSearchText(query.trim());
  if (!normalizedQuery && !compactQuery) return true;

  const text = styleSearchFields(entry).join(' ');
  const normalizedText = normalizeSearchText(text);
  const compactText = compactSearchText(text);

  return normalizedText.includes(normalizedQuery) || (!!compactQuery && compactText.includes(compactQuery));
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
  return preset.displayTags?.slice(0, 4) || [];
}

function matchesTag(entry: StyleEntry, tag: DiscoveryTag | null) {
  if (!tag) return true;
  const tags = tag.type === 'mood' ? entry.preset.moodTags : entry.preset.soundTags;
  return tags?.includes(tag.id) || false;
}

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
  const [discoveryTags, setDiscoveryTags] = useState<DiscoveryTag[]>([]);
  const searchRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    fetchDiscoveryTags()
      .then(data => setDiscoveryTags(data.tags))
      .catch(() => setDiscoveryTags([]));
  }, []);

  const moodTags = useMemo(() => (
    discoveryTags.filter(tag => tag.type === 'mood').sort((a, b) => a.sortOrder - b.sortOrder)
  ), [discoveryTags]);

  const soundTags = useMemo(() => (
    discoveryTags.filter(tag => tag.type === 'sound').sort((a, b) => a.sortOrder - b.sortOrder)
  ), [discoveryTags]);

  const tagLabelById = useMemo(() => (
    new Map(discoveryTags.map(tag => [tag.id, tag.label]))
  ), [discoveryTags]);

  const entries = useMemo<StyleEntry[]>(() => (
    categories.flatMap(category => category.subStyles.map(preset => ({ category, preset })))
  ), [categories]);

  const selectedEntry = useMemo(() => (
    entries.find(entry => entry.preset.id === selectedSubStyle) || null
  ), [entries, selectedSubStyle]);

  const activeCategoryGroup = categories.find(category => category.id === activeCategory) || categories[0];
  const moodTag = moodTags.find(tag => tag.id === activeMood) || null;
  const soundTag = soundTags.find(tag => tag.id === activeSound) || null;
  const normalizedQuery = query.trim();

  const recommended = useMemo(() => (
    entries
      .filter(entry => entry.preset.isFeatured)
      .sort((a, b) => (a.preset.featuredOrder || 0) - (b.preset.featuredOrder || 0))
  ), [entries]);

  const typeBeatEntries = useMemo(() => (
    entries.filter(entry => entry.category.id === 'type-beat' || entry.preset.id.includes('-type'))
  ), [entries]);

  const searchResults = useMemo(() => {
    if (!normalizedQuery) return [];
    const docs = entries.map(entry => {
      const { preset, category } = entry;
      const fields = styleSearchFields(entry);
      const searchText = fields.join(' ');
      return {
        entry,
        id: preset.id,
        name: preset.name,
        parentStyle: preset.parentStyle,
        category: category.name,
        aliases: (preset.searchAliases || []).join(' '),
        tags: [
          ...(preset.displayTags || []),
          ...(preset.moodTags || []),
          ...(preset.soundTags || []),
        ].join(' '),
        searchText,
        compactText: compactSearchText(searchText),
      };
    });
    const fuse = new Fuse(docs, {
      threshold: 0.35,
      ignoreLocation: true,
      minMatchCharLength: 2,
      keys: [
        { name: 'name', weight: 4 },
        { name: 'id', weight: 3 },
        { name: 'compactText', weight: 3 },
        { name: 'aliases', weight: 3 },
        { name: 'tags', weight: 2 },
        { name: 'category', weight: 1.5 },
        { name: 'parentStyle', weight: 1.5 },
        { name: 'searchText', weight: 1 },
      ],
    });
    const result = fuse.search(normalizedQuery).map(item => item.item.entry);
    return result.length ? result : entries.filter(entry => matchesSearch(entry, normalizedQuery));
  }, [entries, normalizedQuery]);

  const moodResults = useMemo(() => (
    entries.filter(entry => matchesTag(entry, moodTag))
  ), [entries, moodTag]);

  const soundResults = useMemo(() => (
    entries.filter(entry => matchesTag(entry, soundTag))
  ), [entries, soundTag]);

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
    const tags = tagsForPreset(preset);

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
        {tags.length > 0 && (
          <div className="style-browser__tag-row">
            {tags.map(tag => <span key={tag}>{tagLabelById.get(tag) || tag}</span>)}
          </div>
        )}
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
        <div className="style-browser__empty">没有找到匹配的风格，请在后台配置标签或换个关键词。</div>
      )}
    </section>
  );

  const renderTagBoard = (
    title: string,
    subtitle: string,
    tags: DiscoveryTag[],
    activeTag: string | null,
    setActiveTag: (id: string | null) => void,
  ) => (
    <section className="style-browser__filter-board">
      <div className="style-browser__section-heading">
        <div>
          <h3>{title}</h3>
          <p>{subtitle}</p>
        </div>
      </div>
      {tags.length > 0 ? (
        <div className="style-browser__filter-grid">
          {tags.map(tag => (
            <button
              key={tag.id}
              className={activeTag === tag.id ? 'style-browser__filter-tile style-browser__filter-tile--active' : 'style-browser__filter-tile'}
              onClick={() => setActiveTag(activeTag === tag.id ? null : tag.id)}
            >
              <Icon icon={tag.icon} />
              <span>{tag.label}</span>
              <small>{tag.subtitle}</small>
            </button>
          ))}
        </div>
      ) : (
        <div className="style-browser__empty">后台还没有配置发现标签。</div>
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
              {tagsForPreset(selectedEntry.preset).length > 0 && (
                <div className="style-selector__mini-tags">
                  {tagsForPreset(selectedEntry.preset).slice(0, 3).map(tag => <span key={tag}>{tagLabelById.get(tag) || tag}</span>)}
                </div>
              )}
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
            {recommended.length > 0 ? recommended.slice(0, 5).map(entry => (
              <button
                key={entry.preset.id}
                className={selectedSubStyle === entry.preset.id ? 'style-selector__quick-item style-selector__quick-item--selected' : 'style-selector__quick-item'}
                onClick={() => selectStyle(entry)}
              >
                <span>{entry.preset.name}</span>
                <small>{entry.category.name}</small>
              </button>
            )) : (
              <div className="style-selector__quick-empty">后台未配置置顶风格</div>
            )}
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
                    {renderResults('推荐起点', '由后台风格管理中的置顶配置决定', recommended)}
                    {renderResults('Type Beat 方向', '按艺人或制作人语境快速选择', typeBeatEntries.slice(0, 6), 'list')}
                  </>
                )}

                {!normalizedQuery && view === 'mood' && (
                  <>
                    {renderTagBoard('Mood Board', '标签来自后台发现标签配置。', moodTags, activeMood, setActiveMood)}
                    {renderResults(activeMood ? `${moodTag?.label} 风格` : '全部氛围结果', activeMood ? moodTag?.subtitle || '' : '选择一个氛围可缩小结果', moodResults)}
                  </>
                )}

                {!normalizedQuery && view === 'sound' && (
                  <>
                    {renderTagBoard('声音特征', '标签来自后台发现标签配置。', soundTags, activeSound, setActiveSound)}
                    {renderResults(activeSound ? `${soundTag?.label} 相关风格` : '全部声音结果', activeSound ? soundTag?.subtitle || '' : '选择一个声音特征可缩小结果', soundResults)}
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
