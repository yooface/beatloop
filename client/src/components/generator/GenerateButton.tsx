import './GenerateButton.scss';

interface Props {
  onClick: () => void;
  loading: boolean;
  disabled: boolean;
  label?: string;
  loadingLabel?: string;
}

export default function GenerateButton({
  onClick,
  loading,
  disabled,
  label = '生成 Beat',
  loadingLabel = '生成中...',
}: Props) {
  return (
    <button
      onClick={onClick}
      disabled={disabled || loading}
      className={`generate-btn ${disabled ? 'generate-btn--disabled' : ''} ${loading ? 'generate-btn--loading' : ''}`}
    >
      {loading ? loadingLabel : label}
    </button>
  );
}
