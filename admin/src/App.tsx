import { Suspense, lazy } from 'react';
import { observer } from 'mobx-react-lite';
import { BrowserRouter, Routes, Route, NavLink, Navigate, useLocation } from 'react-router-dom';
import { ConfigProvider, theme, Layout, Menu, App as AntApp, Spin } from 'antd';
import { PartitionOutlined, ControlOutlined, EditOutlined, CustomerServiceOutlined, ApiOutlined, UserOutlined, HistoryOutlined } from '@ant-design/icons';
import zhCN from 'antd/locale/zh_CN';
import LoginPage from './pages/LoginPage';
import { authStore } from './stores';
import './styles/app.scss';

const StyleManager = lazy(() => import('./pages/StyleManager'));
const DrumEditor = lazy(() => import('./pages/DrumEditor'));
const PromptEditor = lazy(() => import('./pages/PromptEditor'));
const OneShotManager = lazy(() => import('./pages/OneShotManager'));
const ModelManager = lazy(() => import('./pages/ModelManager'));
const UserManager = lazy(() => import('./pages/UserManager'));
const HistoryViewer = lazy(() => import('./pages/HistoryViewer'));

const { Header, Content } = Layout;

const menuItems = [
  { key: '/styles', icon:<PartitionOutlined style={{ fontSize: 18 }} />, label: <NavLink to="/styles">风格管理</NavLink> },
  { key: '/drums', icon: <ControlOutlined style={{ fontSize: 18 }} />, label: <NavLink to="/drums">鼓组编排</NavLink> },
  { key: '/oneshots', icon: <CustomerServiceOutlined style={{ fontSize: 18 }} />, label: <NavLink to="/oneshots">Oneshot 音色库</NavLink> },
  { key: '/history', icon: <HistoryOutlined style={{ fontSize: 18 }} />, label: <NavLink to="/history">生成记录</NavLink> },
  { key: '/users', icon: <UserOutlined style={{ fontSize: 18 }} />, label: <NavLink to="/users">用户管理</NavLink> },
  { key: '/models', icon: <ApiOutlined style={{ fontSize: 18 }} />, label: <NavLink to="/models">模型管理</NavLink> },
  { key: '/prompts', icon: <EditOutlined style={{ fontSize: 18 }} />, label: <NavLink to="/prompts">Prompt 管理</NavLink> },
];

const routerBasename = import.meta.env.BASE_URL.replace(/\/$/, '') || undefined;

function AppLayout() {
  const { pathname } = useLocation();
  const logoUrl = `${import.meta.env.BASE_URL}images/logo.png`;

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Header className="header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 24, width: '100%' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <img src={logoUrl} alt="Beat Loop" style={{ width: 24, height: 24 }} />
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
            <Route path="/models" element={<ModelManager />} />
            <Route path="/users" element={<UserManager />} />
            <Route path="/history" element={<HistoryViewer />} />
            <Route path="*" element={<Navigate to="/styles" replace />} />
          </Routes>
        </Suspense>
      </Content>
    </Layout>
  );
}

const App = observer(function App() {
  if (!authStore.authorized) {
    return (
      <ConfigProvider theme={{ algorithm: theme.darkAlgorithm }} locale={zhCN}>
        <LoginPage onSuccess={() => {}} />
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
        <BrowserRouter basename={routerBasename}>
          <AppLayout />
        </BrowserRouter>
      </AntApp>
    </ConfigProvider>
  );
});

export default App;
