import './LoadingSpinner.scss';

interface Props {
  message?: string;
  subMessage?: string;
}

export default function LoadingSpinner({ message = '加载中...', subMessage }: Props) {
  return (
    <div className="loading-spinner">
      <div className="loading-spinner__circle" />
      <div className="loading-spinner__message">{message}</div>
      {subMessage && (
        <div className="loading-spinner__sub">{subMessage}</div>
      )}
    </div>
  );
}
