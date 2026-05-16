import type { StyleCategory, SubStyle, StyleCategoryGroup } from 'shared';

interface Props {
  categories: StyleCategoryGroup[];
  activeCategory: StyleCategory;
  onCategoryChange: (c: StyleCategory) => void;
  selectedSubStyle: SubStyle | null;
  onSubStyleSelect: (s: SubStyle) => void;
}

const TAB_STYLE: React.CSSProperties = {
  flex: 1,
  padding: '10px 0',
  background: 'transparent',
  color: 'var(--text-tertiary)',
  fontSize: '14px',
  fontWeight: 600,
  borderBottom: '2px solid transparent',
  cursor: 'pointer',
  transition: 'all 0.15s',
};

export default function StyleSelector({ categories, activeCategory, onCategoryChange, selectedSubStyle, onSubStyleSelect }: Props) {
  return (
    <div>
      <div style={{ fontSize: '13px', color: 'var(--text-secondary)', marginBottom: 8 }}>风格选择</div>

      {/* Category tabs */}
      <div style={{ display: 'flex', marginBottom: 12, borderBottom: '1px solid var(--border)' }}>
        <button
          style={{
            ...TAB_STYLE,
            color: activeCategory === 'boom-bap' ? 'var(--text-primary)' : 'var(--text-tertiary)',
            borderBottomColor: activeCategory === 'boom-bap' ? 'var(--accent-primary)' : 'transparent',
          }}
          onClick={() => onCategoryChange('boom-bap')}
        >
          Boom Bap
        </button>
        <button
          style={{
            ...TAB_STYLE,
            color: activeCategory === 'trap' ? 'var(--text-primary)' : 'var(--text-tertiary)',
            borderBottomColor: activeCategory === 'trap' ? 'var(--accent-primary)' : 'transparent',
          }}
          onClick={() => onCategoryChange('trap')}
        >
          Trap
        </button>
      </div>

      {/* Sub-style grid */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        {categories
          .find(c => c.id === activeCategory)
          ?.subStyles.map(sub => {
            const isSelected = selectedSubStyle === sub.id;
            return (
              <button
                key={sub.id}
                onClick={() => onSubStyleSelect(sub.id)}
                style={{
                  padding: '10px 12px',
                  background: isSelected ? 'var(--accent-muted)' : 'var(--bg-primary)',
                  border: isSelected ? '1px solid var(--accent-primary)' : '1px solid var(--border)',
                  borderRadius: 'var(--radius-md)',
                  cursor: 'pointer',
                  textAlign: 'left',
                  transition: 'all 0.15s',
                }}
              >
                <div style={{
                  fontSize: '13px',
                  fontWeight: 600,
                  color: isSelected ? 'var(--accent-primary)' : 'var(--text-primary)',
                }}>
                  {sub.name}
                </div>
                <div style={{
                  fontSize: '11px',
                  color: 'var(--text-tertiary)',
                  marginTop: 2,
                }}>
                  {sub.description.slice(0, 50)}...
                </div>
                <div style={{
                  fontSize: '11px',
                  color: 'var(--text-tertiary)',
                  marginTop: 4,
                  display: 'flex',
                  gap: 12,
                }}>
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
