export default function Header() {
  return (
    <header style={{
      padding: '12px 24px',
      borderBottom: '1px solid var(--border)',
      background: 'var(--bg-secondary)',
      display: 'flex',
      alignItems: 'center',
      gap: 12,
    }}>
      <span style={{ fontSize: '22px' }}>&#9835;</span>
      <span style={{ fontSize: '18px', fontWeight: 700, color: 'var(--text-primary)' }}>
        Beat Inspiration
      </span>
      <span style={{ fontSize: '13px', color: 'var(--accent-primary)', marginLeft: 8 }}>
        AI 嘻哈 Beat MIDI 生成器
      </span>
    </header>
  );
}
