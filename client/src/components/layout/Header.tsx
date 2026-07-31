import { useEffect, useState } from 'react';
import { NavLink } from 'react-router-dom';
import { Icon } from '@iconify/react';
import { observer } from 'mobx-react-lite';
import { historyStore, themeStore } from '../../stores';
import './Header.scss';
import logoDarkUrl from '../../assets/images/logo_white.png';
import logoLightUrl from '../../assets/images/logo.png';

const Header = observer(function Header() {
  const logoUrl = themeStore.isLight ? logoLightUrl : logoDarkUrl;
  const [desktopWindow, setDesktopWindow] = useState<{ maximized: boolean } | null>(null);

  useEffect(() => {
    const controls = window.beatLoopDesktop?.windowControls;
    if (!controls) return;
    const unsubscribe = controls.onStateChange(setDesktopWindow);
    return unsubscribe;
  }, []);

  return (
    <header className={`header${historyStore.hideCompleteBeatMode ? ' header--single-mode' : ''}`}>
      <NavLink to="/" className="header__brand">
        <img src={logoUrl} alt="Beat Loop" className="header__logo" />
        <span className="header__title">Beat Loop</span>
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
        <button
          className="header__icon-btn"
          onClick={() => themeStore.toggle()}
          title={themeStore.isLight ? '切换到暗色' : '切换到明亮'}
          aria-label={themeStore.isLight ? '切换到暗色' : '切换到明亮'}
        >
          <Icon icon={themeStore.isLight ? 'mdi:weather-night' : 'mdi:white-balance-sunny'} />
        </button>

        {desktopWindow && (
          <div className="header__window-controls" aria-label="窗口控制">
            <button className="header__window-btn" onClick={() => window.beatLoopDesktop?.windowControls.minimize()} title="最小化" aria-label="最小化">
              <Icon icon="mdi:minus" />
            </button>
            <button className="header__window-btn" onClick={() => window.beatLoopDesktop?.windowControls.toggleMaximize()} title={desktopWindow.maximized ? '还原窗口' : '最大化'} aria-label={desktopWindow.maximized ? '还原窗口' : '最大化'}>
              <Icon icon={desktopWindow.maximized ? 'mdi:window-restore' : 'mdi:checkbox-blank-outline'} />
            </button>
            <button className="header__window-btn header__window-btn--close" onClick={() => window.beatLoopDesktop?.windowControls.close()} title="关闭" aria-label="关闭">
              <Icon icon="mdi:close" />
            </button>
          </div>
        )}
      </div>
    </header>
  );
});

export default Header;
