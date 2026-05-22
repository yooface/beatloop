import { NavLink, useNavigate } from 'react-router-dom';
import { Button } from 'antd';
import { UserOutlined, HistoryOutlined, SettingOutlined } from '@ant-design/icons';
import { observer } from 'mobx-react-lite';
import { userStore } from '../../stores';
import './Header.scss';
import logoUrl from '../../assets/images/logo_white.png';

const Header = observer(function Header() {
  const navigate = useNavigate();

  return (
    <header className="header">
      <NavLink to="/" className="header__brand">
        <img src={logoUrl} alt="Beat Loop" className="header__logo" />
        <span className="header__title">Beat Loop</span>
      </NavLink>

      <div style={{ flex: 1 }} />

      <NavLink to="/history" className={({ isActive }) => `header__link${isActive ? ' header__link--active' : ''}`}>
        <HistoryOutlined style={{ marginRight: 4 }} />生成历史
      </NavLink>

      {/* <button className="header__settings" onClick={() => navigate('/settings')} title="设置">
        <SettingOutlined />
      </button> */}

      {userStore.isLoggedIn ? (
        <button className="header__user" onClick={() => navigate('/settings')}>
          <UserOutlined style={{ marginRight: 6 }} />
          {userStore.user?.nickname}
        </button>
      ) : (
        <Button icon={<UserOutlined />} size="small" onClick={() => userStore.setLoginOpen(true)}
          style={{ background: 'var(--accent-primary)', border: 'none', color: '#000', fontWeight: 600 }}>
          登录
        </Button>
      )}
    </header>
  );
});

export default Header;
