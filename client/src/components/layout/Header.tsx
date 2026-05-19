import { Icon } from '@iconify/react';
import './Header.scss';

export default function Header() {
  return (
    <header className="header">
      <Icon icon="ph:music-notes-fill" width={24} height={24} style={{ color: 'var(--accent-primary)', flexShrink: 0 }} />
      <span className="header__title">Beat Inspiration</span>
      <span className="header__subtitle">AI 嘻哈 Beat MIDI 生成器</span>
    </header>
  );
}
