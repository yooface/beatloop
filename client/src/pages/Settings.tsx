import { observer } from 'mobx-react-lite';
import { Button, Avatar, Card } from 'antd';
import { UserOutlined, MailOutlined, LogoutOutlined, HistoryOutlined } from '@ant-design/icons';
import { userStore } from '../stores';
import { useNavigate } from 'react-router-dom';
import './Settings.scss';

const Settings = observer(function Settings() {
  const navigate = useNavigate();

  if (!userStore.isLoggedIn) {
    return (
      <div className="settings-page">
        <div className="settings-page__empty">
          <UserOutlined style={{ fontSize: 56, color: '#555', marginBottom: 20 }} />
          <h2 style={{ color: '#fff', margin: '0 0 8px' }}>尚未登录</h2>
          <p style={{ color: '#888', margin: '0 0 24px' }}>登录后可查看个人中心和管理你的创作记录</p>
          <Button type="primary" size="large" onClick={() => userStore.setLoginOpen(true)}>立即登录</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="settings-page">
      <h1 className="settings-page__heading">个人中心</h1>
      <p className="settings-page__sub">管理你的账号和创作</p>

      <Card className="settings-card">
        <div className="settings-card__profile">
          <Avatar size={80} icon={<UserOutlined />} style={{ backgroundColor: '#1DB954', flexShrink: 0 }} />
          <div className="settings-card__info">
            <div className="settings-card__nickname">{userStore.user?.nickname}</div>
            <div className="settings-card__email">
              <MailOutlined style={{ marginRight: 6 }} />{userStore.user?.email}
            </div>
          </div>
        </div>
      </Card>

      <div className="settings-actions">
        <Card hoverable className="settings-actions__item" onClick={() => navigate('/history')}>
          <HistoryOutlined style={{ fontSize: 24, color: '#1DB954' }} />
          <div>
            <div className="settings-actions__title">生成历史</div>
            <div className="settings-actions__desc">查看和回放所有 Beat 记录</div>
          </div>
        </Card>

        <Card hoverable className="settings-actions__item settings-actions__item--danger"
          onClick={() => { userStore.logout(); navigate('/'); }}>
          <LogoutOutlined style={{ fontSize: 24, color: '#E74C3C' }} />
          <div>
            <div className="settings-actions__title" style={{ color: '#E74C3C' }}>退出登录</div>
            <div className="settings-actions__desc">注销当前账号</div>
          </div>
        </Card>
      </div>
    </div>
  );
});

export default Settings;
