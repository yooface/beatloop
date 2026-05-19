import React, { useState } from 'react';
import { ConfigProvider, theme, Layout, Menu, App as AntApp } from 'antd';
import { SoundOutlined, CustomerServiceOutlined, FileTextOutlined, AudioOutlined } from '@ant-design/icons';
import zhCN from 'antd/locale/zh_CN';
import LoginPage from './pages/LoginPage';
import StyleManager from './pages/StyleManager';
import DrumEditor from './pages/DrumEditor';
import PromptEditor from './pages/PromptEditor';
import OneShotManager from './pages/OneShotManager';
import { getAdminKey } from './services/admin-api';

const { Header, Content } = Layout;

type PageKey = 'styles' | 'drums' | 'prompts' | 'oneshots';

const menuItems = [
  { key: 'styles', icon: <SoundOutlined />, label: '风格管理' },
  { key: 'drums', icon: <CustomerServiceOutlined />, label: '鼓组编辑' },
  { key: 'prompts', icon: <FileTextOutlined />, label: 'Prompt 模板' },
  { key: 'oneshots', icon: <AudioOutlined />, label: 'One-Shot 管理' },
];

export default function App() {
  const [authorized, setAuthorized] = useState(!!getAdminKey());
  const [page, setPage] = useState<PageKey>('styles');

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
        <Layout style={{ minHeight: '100vh' }}>
          <Header style={{
            display: 'flex', alignItems: 'center', padding: '0 24px',
            background: '#1E1E1E', borderBottom: '1px solid #333',
            justifyContent: 'space-between',
            userSelect: 'none',
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            zIndex: 14,
            width: '100%',
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 24, width: '100%' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <img src="/images/logo.png" alt="Beat Loop" style={{ width: 24, height: 24 }} />
                <span style={{ color: '#1DB954', fontWeight: 700, fontSize: 18 }}>
                  Beat Loop Admin
                </span>
              </div>
              <Menu
                mode="horizontal"
                selectedKeys={[page]}
                onClick={({ key }) => setPage(key as PageKey)}
                items={menuItems}
                style={{ background: 'transparent', borderBottom: 'none', flex:1 }}
                theme="dark"
              />
            </div>
          </Header>
          <Content style={{ padding: 24, background: '#121212', marginTop: 64 }}>
            {page === 'styles' && <StyleManager />}
            {page === 'drums' && <DrumEditor />}
            {page === 'prompts' && <PromptEditor />}
            {page === 'oneshots' && <OneShotManager />}
          </Content>
        </Layout>
      </AntApp>
    </ConfigProvider>
  );
}
