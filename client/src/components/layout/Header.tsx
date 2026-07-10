import { NavLink, useNavigate } from 'react-router-dom';
import { useEffect } from 'react';
import { Button } from 'antd';
import { Icon } from '@iconify/react';
import { observer } from 'mobx-react-lite';
import { historyStore, quotaStore, themeStore, userStore } from '../../stores';
import './Header.scss';
import logoDarkUrl from '../../assets/images/logo_white.png';
import logoLightUrl from '../../assets/images/logo.png';

const Header = observer(function Header() {
  const navigate = useNavigate();
  const logoUrl = themeStore.isLight ? logoLightUrl : logoDarkUrl;

  useEffect(() => {
    quotaStore.fetch().catch(() => {});
    historyStore.fetchPublicSettings().catch(() => {});
  }, [userStore.isLoggedIn]);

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
        {quotaStore.quota && (
          <button
            type="button"
            className={`header__quota${quotaStore.quota.remaining <= 0 ? ' header__quota--empty' : ''}`}
            onClick={() => !userStore.isLoggedIn && userStore.setLoginOpen(true)}
            title={userStore.isLoggedIn ? '今日免费生成剩余次数' : '游客今日免费生成剩余次数，登录后可获得更多次数'}
          >
            <Icon icon="mdi:ticket-percent-outline" className="header__icon" />
            <span>{quotaStore.label}</span>
          </button>
        )}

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

        {userStore.isLoggedIn ? (
          <button className="header__user" onClick={() => navigate('/settings')}>
            <Icon icon="mdi:account-circle-outline" className="header__icon" />
            {userStore.user?.nickname}
          </button>
        ) : (
          <Button
            icon={<Icon icon="mdi:account-circle-outline" />}
            size="small"
            onClick={() => userStore.setLoginOpen(true)}
            style={{ background: 'var(--accent-primary)', border: 'none', color: 'var(--text-inverse)', fontWeight: 600 }}
          >
            登录
          </Button>
        )}
      </div>
    </header>
  );
});

export default Header;
