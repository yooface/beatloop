import type { StyleCategory, SubStyle, StyleCategoryGroup } from '../../types/composition';
import './StyleSelector.scss';

interface Props {
  categories: StyleCategoryGroup[];
  activeCategory: StyleCategory;
  onCategoryChange: (c: StyleCategory) => void;
  selectedSubStyle: SubStyle | null;
  onSubStyleSelect: (s: SubStyle) => void;
}

export default function StyleSelector({ categories, activeCategory, onCategoryChange, selectedSubStyle, onSubStyleSelect }: Props) {
  return (
    <div className="style-selector">
      <div className="style-selector__title">风格选择</div>

      <div className="style-selector__tabs">
        <button
          className={`style-selector__tab ${activeCategory === 'boom-bap' ? 'style-selector__tab--active' : ''}`}
          onClick={() => onCategoryChange('boom-bap')}
        >
          Boom Bap
        </button>
        <button
          className={`style-selector__tab ${activeCategory === 'trap' ? 'style-selector__tab--active' : ''}`}
          onClick={() => onCategoryChange('trap')}
        >
          Trap
        </button>
      </div>

      <div className="style-selector__list">
        {categories
          .find(c => c.id === activeCategory)
          ?.subStyles.map(sub => {
            const isSelected = selectedSubStyle === sub.id;
            return (
              <button
                key={sub.id}
                onClick={() => onSubStyleSelect(sub.id)}
                className={`style-selector__card ${isSelected ? 'style-selector__card--selected' : ''}`}
              >
                <div className={`style-selector__card-name ${isSelected ? 'style-selector__card-name--selected' : ''}`}>
                  {sub.name}
                </div>
                <div className="style-selector__card-desc">
                  {sub.description.slice(0, 50)}...
                </div>
                <div className="style-selector__card-meta">
                  <span>BPM {sub.bpm.default}</span>
                  <span>{sub.keys.slice(0, 2).join(' / ')}</span>
                </div>
              </button>
            );
          })}
      </div>
    </div>
  );
}
