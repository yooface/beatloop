import { Icon } from '@iconify/react';

interface Props {
  message: string;
  onRetry?: () => void;
}

export default function ErrorAlert({ message, onRetry }: Props) {
  return (
    <div style={{
      margin: '48px auto',
      maxWidth: 500,
      padding: 24,
      background: 'rgba(231, 76, 60, 0.1)',
      border: '1px solid var(--error)',
      borderRadius: 'var(--radius-lg)',
      textAlign: 'center',
    }}>
      <Icon icon="material-symbols:warning-rounded" width={36} height={36} style={{ color: 'var(--error)', marginBottom: 12 }} />
      <div style={{ color: 'var(--error)', fontWeight: 600, marginBottom: 8 }}>生成失败</div>
      <div style={{ color: 'var(--text-secondary)', fontSize: '14px', marginBottom: 16 }}>{message}</div>
      {onRetry && (
        <button
          onClick={onRetry}
          style={{
            padding: '8px 24px',
            background: 'var(--error)',
            color: '#fff',
            border: 'none',
            borderRadius: 'var(--radius-md)',
            fontWeight: 600,
            cursor: 'pointer',
          }}
        >
          重试
        </button>
      )}
    </div>
  );
}
