import { Suspense, lazy } from 'react';
import { observer } from 'mobx-react-lite';
import { BrowserRouter, Routes, Route, NavLink, Navigate, useLocation } from 'react-router-dom';
import { ConfigProvider, theme, Layout, Menu, App as AntApp, Spin } from 'antd';
import { PartitionOutlined, EditOutlined, CustomerServiceOutlined, ApiOutlined, UserOutlined, HistoryOutlined, SettingOutlined } from '@ant-design/icons';
import { Icon } from '@iconify/react';
import zhCN from 'antd/locale/zh_CN';
import LoginPage from './pages/LoginPage';
import { authStore, themeStore } from './stores';
import logo from './assets/images/logo.png';
import logoWhite from './assets/images/logo_white.png';
import './styles/app.scss';

const Dashboard = lazy(() => import('./pages/Dashboard'));
const StyleManager = lazy(() => import('./pages/StyleManager'));
const PromptEditor = lazy(() => import('./pages/PromptEditor'));
const OneShotManager = lazy(() => import('./pages/OneShotManager'));
const ModelManager = lazy(() => import('./pages/ModelManager'));
const UserManager = lazy(() => import('./pages/UserManager'));
const HistoryViewer = lazy(() => import('./pages/HistoryViewer'));
const SystemSettings = lazy(() => import('./pages/SystemSettings'));

const { Header, Content } = Layout;

const menuItems = [
  { key: '/', icon: <Icon icon="mdi:view-dashboard-outline" style={{ fontSize: 18 }} />, label: <NavLink to="/">看板</NavLink> },
  { key: '/styles', icon:<PartitionOutlined style={{ fontSize: 18 }} />, label: <NavLink to="/styles">风格管理</NavLink> },
  { key: '/oneshots', icon: <CustomerServiceOutlined style={{ fontSize: 18 }} />, label: <NavLink to="/oneshots">Oneshot 音色库</NavLink> },
  { key: '/history', icon: <HistoryOutlined style={{ fontSize: 18 }} />, label: <NavLink to="/history">生成记录</NavLink> },
  { key: '/users', icon: <UserOutlined style={{ fontSize: 18 }} />, label: <NavLink to="/users">用户管理</NavLink> },
  { key: '/models', icon: <ApiOutlined style={{ fontSize: 18 }} />, label: <NavLink to="/models">模型管理</NavLink> },
  { key: '/prompts', icon: <EditOutlined style={{ fontSize: 18 }} />, label: <NavLink to="/prompts">Prompt 管理</NavLink> },
  { key: '/settings', icon: <SettingOutlined style={{ fontSize: 18 }} />, label: <NavLink to="/settings">系统设置</NavLink> },
];

const routerBasename = import.meta.env.BASE_URL.replace(/\/$/, '') || undefined;

function AppLayout() {
  const { pathname } = useLocation();
  const isLight = themeStore.isLight;
  const logoUrl = isLight ? logo : logoWhite;

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Header className="header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 24, width: '100%' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <img src={logoUrl} alt="Beat Loop" style={{ width: 24, height: 24 }} />
            <span style={{ color: 'var(--admin-accent)', fontWeight: 700, fontSize: 18 }}>
              Beat Loop Admin
            </span>
          </div>
          <Menu
            mode="horizontal"
            selectedKeys={[pathname]}
            items={menuItems}
            style={{ background: 'transparent', borderBottom: 'none', flex: 1 }}
            theme={isLight ? 'light' : 'dark'}
          />
          <button
            className="header__theme"
            onClick={() => themeStore.toggle()}
            title={isLight ? '切换到暗色主题' : '切换到明亮主题'}
            aria-label={isLight ? '切换到暗色主题' : '切换到明亮主题'}
          >
            <Icon icon={isLight ? 'mdi:weather-night' : 'mdi:white-balance-sunny'} />
          </button>
          <button
            className="header__logout"
            onClick={() => authStore.logout()}
            title="退出登录"
            aria-label="退出登录"
          >
            <Icon icon="mdi:logout" />
          </button>
        </div>
      </Header>
      <Content style={{ padding: 24, background: 'var(--admin-bg)', marginTop: 64 }}>
        <Suspense fallback={<div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: 400 }}><Spin size="large" /></div>}>
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/styles" element={<StyleManager />} />
            <Route path="/oneshots" element={<OneShotManager />} />
            <Route path="/prompts" element={<PromptEditor />} />
            <Route path="/models" element={<ModelManager />} />
            <Route path="/users" element={<UserManager />} />
            <Route path="/history" element={<HistoryViewer />} />
            <Route path="/settings" element={<SystemSettings />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </Content>
    </Layout>
  );
}

const App = observer(function App() {
  const isLight = themeStore.isLight;
  const antTokens = {
    colorPrimary: isLight ? '#168E43' : '#1DB954',
    borderRadius: 6,
    colorBgContainer: isLight ? '#FFFFFF' : '#1E1E1E',
    colorBgElevated: isLight ? '#FFFFFF' : '#242424',
    colorBgLayout: isLight ? '#FFFFFF' : '#121212',
    colorFillAlter: isLight ? '#F4F5F1' : '#2A2A2A',
    colorText: isLight ? '#161915' : '#FFFFFF',
    colorTextSecondary: isLight ? '#51584F' : '#B3B3B3',
    colorTextTertiary: isLight ? '#7A8376' : '#7D7D7D',
    colorBorder: isLight ? '#DADDD4' : '#333333',
  };

  if (!authStore.authorized) {
    return (
      <ConfigProvider
        theme={{ algorithm: isLight ? theme.defaultAlgorithm : theme.darkAlgorithm, token: antTokens }}
        locale={zhCN}
      >
        <LoginPage onSuccess={() => {}} />
      </ConfigProvider>
    );
  }

  return (
    <ConfigProvider
      theme={{
        algorithm: isLight ? theme.defaultAlgorithm : theme.darkAlgorithm,
        token: antTokens,
      }}
      locale={zhCN}
    >
      <AntApp>
        <BrowserRouter basename={routerBasename}>
          <AppLayout />
        </BrowserRouter>
      </AntApp>
    </ConfigProvider>
  );
});

export default App;
