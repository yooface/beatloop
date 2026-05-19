import './GenerateButton.scss';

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
      className={`generate-btn ${disabled ? 'generate-btn--disabled' : ''} ${loading ? 'generate-btn--loading' : ''}`}
    >
      {loading ? '生成中...' : '生成 Beat'}
    </button>
  );
}
