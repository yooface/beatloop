import React, { useState } from 'react';
import { Input, Button, Card, Typography, Space } from 'antd';
import { LockOutlined } from '@ant-design/icons';
import { setAdminKey } from '../services/admin-api';

const { Title, Text } = Typography;

interface Props {
  onSuccess: () => void;
}

export default function LoginPage({ onSuccess }: Props) {
  const [key, setKey] = useState('');
  const [error, setError] = useState('');

  const handleLogin = async () => {
    setAdminKey(key);
    localStorage.setItem('admin-key', key);
    try {
      const resp = await fetch('/api/admin/styles', {
        headers: { 'x-admin-key': key },
      });
      if (resp.ok) {
        onSuccess();
      } else {
        setError('Admin Key 不正确');
        setAdminKey('');
        localStorage.removeItem('admin-key');
      }
    } catch {
      setError('无法连接到服务器');
      setAdminKey('');
    }
  };

  return (
    <div style={{
      display: 'flex', justifyContent: 'center', alignItems: 'center',
      minHeight: '100vh', background: '#121212',
    }}>
      <Card style={{ width: 400 }} styles={{ body: { padding: 32 } }}>
        <Space direction="vertical" size="large" style={{ width: '100%' }}>
          <div style={{ textAlign: 'center' }}>
            <Title level={3} style={{ color: '#1DB954', margin: 0 }}>
              Beat Inspiration
            </Title>
            <Text type="secondary">Admin Panel</Text>
          </div>
          <Input.Password
            prefix={<LockOutlined />}
            placeholder="Admin Key"
            value={key}
            onChange={e => { setKey(e.target.value); setError(''); }}
            onPressEnter={handleLogin}
            size="large"
          />
          {error && <Text type="danger">{error}</Text>}
          <Button type="primary" block size="large" onClick={handleLogin}>
            登录
          </Button>
        </Space>
      </Card>
    </div>
  );
}
