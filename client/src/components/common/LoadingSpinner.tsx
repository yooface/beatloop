interface Props {
  message?: string;
  subMessage?: string;
}

export default function LoadingSpinner({ message = '加载中...', subMessage }: Props) {
  return (
    <div style={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      height: '60vh',
      flexDirection: 'column',
      gap: 16,
    }}>
      <div style={{
        width: 48,
        height: 48,
        border: '3px solid var(--border)',
        borderTopColor: 'var(--accent-primary)',
        borderRadius: '50%',
        animation: 'spin 0.8s linear infinite',
      }} />
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      <div style={{ color: 'var(--text-primary)', fontSize: '16px' }}>{message}</div>
      {subMessage && (
        <div style={{ color: 'var(--text-tertiary)', fontSize: '13px' }}>{subMessage}</div>
      )}
    </div>
  );
}
