import './Header.scss';
import logoUrl from '../../assets/images/logo_white.png';

export default function Header() {
  return (
    <header className="header">
      <img src={logoUrl} alt="Beat Loop" className="header__logo" />
      <span className="header__title">Beat Loop</span>
      <span className="header__subtitle">HipHop Beat 灵感获取 | MIDI生成</span>
    </header>
  );
}
