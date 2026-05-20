import { useState, Suspense, lazy } from 'react';
import { BrowserRouter, Routes, Route, NavLink, Navigate, useLocation } from 'react-router-dom';
import { ConfigProvider, theme, Layout, Menu, App as AntApp, Spin } from 'antd';
import { SoundOutlined, CustomerServiceOutlined, FileTextOutlined, AudioOutlined } from '@ant-design/icons';
import zhCN from 'antd/locale/zh_CN';
import LoginPage from './pages/LoginPage';
import { getAdminKey } from './services/admin-api';
import './styles/app.scss';

const StyleManager = lazy(() => import('./pages/StyleManager'));
const DrumEditor = lazy(() => import('./pages/DrumEditor'));
const PromptEditor = lazy(() => import('./pages/PromptEditor'));
const OneShotManager = lazy(() => import('./pages/OneShotManager'));

const { Header, Content } = Layout;

const menuItems = [
  { key: '/styles', icon: <SoundOutlined />, label: <NavLink to="/styles">风格管理</NavLink> },
  { key: '/drums', icon: <CustomerServiceOutlined />, label: <NavLink to="/drums">鼓组编辑</NavLink> },
  { key: '/oneshots', icon: <AudioOutlined />, label: <NavLink to="/oneshots">One-Shot 管理</NavLink> },
  { key: '/prompts', icon: <FileTextOutlined />, label: <NavLink to="/prompts">Prompt 模板</NavLink> },
];

function AppLayout() {
  const { pathname } = useLocation();

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Header className="header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 24, width: '100%' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <img src="/images/logo.png" alt="Beat Loop" style={{ width: 24, height: 24 }} />
            <span style={{ color: '#1DB954', fontWeight: 700, fontSize: 18 }}>
              Beat Loop Admin
            </span>
          </div>
          <Menu
            mode="horizontal"
            selectedKeys={[pathname]}
            items={menuItems}
            style={{ background: 'transparent', borderBottom: 'none', flex: 1 }}
            theme="dark"
          />
        </div>
      </Header>
      <Content style={{ padding: 24, background: '#121212', marginTop: 64 }}>
        <Suspense fallback={<div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: 400 }}><Spin size="large" /></div>}>
          <Routes>
            <Route path="/styles" element={<StyleManager />} />
            <Route path="/drums" element={<DrumEditor />} />
            <Route path="/oneshots" element={<OneShotManager />} />
            <Route path="/prompts" element={<PromptEditor />} />
            <Route path="*" element={<Navigate to="/styles" replace />} />
          </Routes>
        </Suspense>
      </Content>
    </Layout>
  );
}

export default function App() {
  const [authorized, setAuthorized] = useState(!!getAdminKey());

  if (!authorized) {
    return (
      <ConfigProvider theme={{ algorithm: theme.darkAlgorithm }} locale={zhCN}>
        <LoginPage onSuccess={() => setAuthorized(true)} />
      </ConfigProvider>
    );
  }

  return (
    <ConfigProvider
      theme={{
        algorithm: theme.darkAlgorithm,
        token: {
          colorPrimary: '#1DB954',
          borderRadius: 6,
          colorBgContainer: '#1E1E1E',
          colorBgLayout: '#121212',
        },
      }}
      locale={zhCN}
    >
      <AntApp>
        <BrowserRouter>
          <AppLayout />
        </BrowserRouter>
      </AntApp>
    </ConfigProvider>
  );
}
