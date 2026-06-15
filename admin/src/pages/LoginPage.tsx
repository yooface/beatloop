import React, { useState } from 'react';
import { Input, Button, Card, Typography, Space } from 'antd';
import { LockOutlined } from '@ant-design/icons';
import { Icon } from '@iconify/react';
import { authStore, themeStore } from '../stores';
import logo from '../assets/images/logo.png';
import logoWhite from '../assets/images/logo_white.png';
import './LoginPage.scss';

const { Title, Text } = Typography;

interface Props { onSuccess: () => void; }

export default function LoginPage({ onSuccess }: Props) {
  const [key, setKey] = useState('');
  const [error, setError] = useState('');
  const logoUrl = themeStore.isLight ? logo : logoWhite;

  const handleLogin = async () => {
    try {
      const resp = await fetch('/api/admin/styles', { headers: { 'x-admin-key': key } });
      if (resp.ok) {
        authStore.login(key);
        onSuccess();
      } else {
        setError('Admin Key 不正确');
      }
    } catch { setError('无法连接到服务器'); }
  };

  return (
    <div className="login-page">
      <button
        className="login-page__theme"
        onClick={() => themeStore.toggle()}
        title={themeStore.isLight ? '切换到暗色主题' : '切换到明亮主题'}
        aria-label={themeStore.isLight ? '切换到暗色主题' : '切换到明亮主题'}
      >
        <Icon icon={themeStore.isLight ? 'mdi:weather-night' : 'mdi:white-balance-sunny'} />
      </button>
      <Card className="login-page__card">
        <Space direction="vertical" size="large" style={{ width: '100%' }}>
          <div className="login-page__header">
            <img src={logoUrl} alt="Beat Loop" className="login-page__logo" />
            <Title level={3} className="login-page__title">Beat Loop</Title>
            <Text type="secondary">Admin Panel</Text>
          </div>
          <Input.Password prefix={<LockOutlined />} placeholder="Admin Key" value={key}
            onChange={e => { setKey(e.target.value); setError(''); }} onPressEnter={handleLogin} size="large" />
          {error && <Text type="danger">{error}</Text>}
          <Button type="primary" block size="large" onClick={handleLogin}>登录</Button>
        </Space>
      </Card>
    </div>
  );
}
