import { NavLink } from 'react-router-dom';
import { Icon } from '@iconify/react';
import { observer } from 'mobx-react-lite';
import { historyStore, themeStore } from '../../stores';
import './Header.scss';
import logoDarkUrl from '../../assets/images/logo_white.png';
import logoLightUrl from '../../assets/images/logo.png';

const Header = observer(function Header() {
  const logoUrl = themeStore.isLight ? logoLightUrl : logoDarkUrl;

  return (
    <header className={`header${historyStore.hideCompleteBeatMode ? ' header--single-mode' : ''}`}>
      <NavLink to="/" className="header__brand">
        <img src={logoUrl} alt="Beat Loop" className="header__logo" />
        <span className="header__title">Beat Loop</span>
        <span className="header__local">本地运行</span>
      </NavLink>

      {!historyStore.hideCompleteBeatMode && (
        <nav className="header__mode-switch" aria-label="生成模式">
          <NavLink to="/" end className={({ isActive }) => `header__mode${isActive ? ' header__mode--active' : ''}`}>
            <Icon icon="mdi:creation-outline" />
            <span>Beat 灵感</span>
          </NavLink>
          <NavLink to="/beat" className={({ isActive }) => `header__mode${isActive ? ' header__mode--active' : ''}`}>
            <Icon icon="mdi:music-box-multiple-outline" />
            <span>完整 Beat</span>
          </NavLink>
        </nav>
      )}

      <div className="header__actions">
        <NavLink to="/history" className={({ isActive }) => `header__link${isActive ? ' header__link--active' : ''}`}>
          <Icon icon="mdi:archive-music-outline" className="header__icon" />
          <span>生成历史</span>
        </NavLink>

        <button
          className="header__icon-btn"
          onClick={() => themeStore.toggle()}
          title={themeStore.isLight ? '切换到暗色' : '切换到明亮'}
          aria-label={themeStore.isLight ? '切换到暗色' : '切换到明亮'}
        >
          <Icon icon={themeStore.isLight ? 'mdi:weather-night' : 'mdi:white-balance-sunny'} />
        </button>

        <NavLink to="/library" className={({ isActive }) => `header__link${isActive ? ' header__link--active' : ''}`}>
          <Icon icon="mdi:folder-music-outline" className="header__icon" />
          <span>本地素材库</span>
        </NavLink>
        <NavLink to="/model-settings" className={({ isActive }) => `header__link${isActive ? ' header__link--active' : ''}`}>
          <Icon icon="mdi:api" className="header__icon" />
          <span>模型设置</span>
        </NavLink>
      </div>
    </header>
  );
});

export default Header;
