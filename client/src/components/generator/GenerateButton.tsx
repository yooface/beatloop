interface Props {
  onClick: () => void;
  loading: boolean;
  disabled: boolean;
}

export default function GenerateButton({ onClick, loading, disabled }: Props) {
  return (
    <button
      onClick={onClick}
      disabled={disabled || loading}
      style={{
        width: '100%',
        padding: '14px 0',
        background: disabled ? 'var(--bg-tertiary)' : 'var(--accent-primary)',
        color: disabled ? 'var(--text-tertiary)' : '#000',
        fontWeight: 700,
        fontSize: '16px',
        borderRadius: 'var(--radius-lg)',
        cursor: disabled || loading ? 'not-allowed' : 'pointer',
        transition: 'all 0.15s',
        opacity: disabled ? 0.5 : 1,
        border: 'none',
      }}
      onMouseOver={e => {
        if (!disabled && !loading) e.currentTarget.style.background = 'var(--accent-hover)';
      }}
      onMouseOut={e => {
        if (!disabled && !loading) e.currentTarget.style.background = 'var(--accent-primary)';
      }}
    >
      {loading ? '生成中...' : '生成 Beat'}
    </button>
  );
}
