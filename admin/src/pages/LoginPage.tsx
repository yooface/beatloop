import React, { useState } from 'react';
import { Input, Button, Card, Typography, Space } from 'antd';
import { LockOutlined } from '@ant-design/icons';
import { setAdminKey } from '../services/admin-api';
import './LoginPage.scss';

const { Title, Text } = Typography;

interface Props { onSuccess: () => void; }

export default function LoginPage({ onSuccess }: Props) {
  const [key, setKey] = useState('');
  const [error, setError] = useState('');

  const handleLogin = async () => {
    setAdminKey(key);
    localStorage.setItem('admin-key', key);
    try {
      const resp = await fetch('/api/admin/styles', { headers: { 'x-admin-key': key } });
      if (resp.ok) { onSuccess(); } else {
        setError('Admin Key 不正确'); setAdminKey(''); localStorage.removeItem('admin-key');
      }
    } catch { setError('无法连接到服务器'); setAdminKey(''); }
  };

  return (
    <div className="login-page">
      <Card className="login-page__card">
        <Space direction="vertical" size="large" style={{ width: '100%' }}>
          <div className="login-page__header">
            <img src="/images/logo.png" alt="Beat Loop" className="login-page__logo" />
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
