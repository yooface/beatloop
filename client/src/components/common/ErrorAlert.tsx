import { Icon } from '@iconify/react';
import './ErrorAlert.scss';

interface Props {
  message: string;
  onRetry?: () => void;
}

export default function ErrorAlert({ message, onRetry }: Props) {
  return (
    <div className="error-alert">
      <Icon icon="material-symbols:warning-rounded" width={36} height={36} style={{ color: 'var(--error)', marginBottom: 12 }} />
      <div className="error-alert__title">生成失败</div>
      <div className="error-alert__message">{message}</div>
      {onRetry && (
        <button onClick={onRetry} className="error-alert__btn">重试</button>
      )}
    </div>
  );
}
