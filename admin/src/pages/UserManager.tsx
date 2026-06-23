import { useState, useEffect, useMemo } from 'react';
import { Table, Button, Popconfirm, Switch, message, Modal, InputNumber, Space, Tag, Typography, Input } from 'antd';
import { DeleteOutlined, EditOutlined, SearchOutlined } from '@ant-design/icons';
import { fetchAllUsers, updateUser, deleteUser, type UserData } from '../services/admin-api';
import './UserManager.scss';

export default function UserManager() {
  const [users, setUsers] = useState<UserData[]>([]);
  const [loading, setLoading] = useState(false);
  const [quotaTarget, setQuotaTarget] = useState<UserData | null>(null);
  const [quotaValue, setQuotaValue] = useState<number | null>(null);
  const [quotaSaving, setQuotaSaving] = useState(false);
  const [search, setSearch] = useState('');

  const filteredUsers = useMemo(() => {
    const keyword = search.trim().toLowerCase();
    if (!keyword) return users;
    return users.filter(user => (
      String(user.id).includes(keyword)
      || user.email.toLowerCase().includes(keyword)
      || user.nickname.toLowerCase().includes(keyword)
    ));
  }, [search, users]);

  const load = async () => {
    setLoading(true);
    try {
      const data = await fetchAllUsers();
      setUsers(data.users);
    } catch { /* */ }
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const handleToggleActive = async (user: UserData) => {
    const newVal = user.is_active ? 0 : 1;
    await updateUser(user.id, { is_active: newVal });
    message.success(newVal ? '已启用' : '已禁用');
    load();
  };

  const handleDelete = async (id: number) => {
    await deleteUser(id);
    message.success('已删除');
    load();
  };

  const openQuotaEditor = (user: UserData) => {
    setQuotaTarget(user);
    setQuotaValue(user.daily_generation_limit_override);
  };

  const saveQuota = async () => {
    if (!quotaTarget) return;
    setQuotaSaving(true);
    try {
      await updateUser(quotaTarget.id, { daily_generation_limit_override: quotaValue });
      message.success(quotaValue === null ? '已恢复继承系统额度' : '用户专属额度已更新');
      setQuotaTarget(null);
      await load();
    } catch (error: any) {
      message.error(error?.message || '额度更新失败');
    } finally {
      setQuotaSaving(false);
    }
  };

  return (
    <div className="user-manager">
      <div className="admin-page-header">
        <div className="admin-page-header__heading">
          <h2 className="admin-page-header__title">用户管理</h2>
          <span className="admin-page-header__meta">
            {search.trim() ? `${filteredUsers.length} / ${users.length} 个用户` : `${users.length} 个用户`}
          </span>
        </div>
        <Input
          className="user-manager__search"
          allowClear
          prefix={<SearchOutlined />}
          placeholder="搜索邮箱、昵称或用户 ID"
          value={search}
          onChange={event => setSearch(event.target.value)}
        />
      </div>

      <Table<UserData>
        dataSource={filteredUsers}
        rowKey="id"
        loading={loading}
        size="middle"
        pagination={false}
        columns={[
          { title: 'ID', dataIndex: 'id', key: 'id', width: 60 },
          { title: '邮箱', dataIndex: 'email', key: 'email' },
          { title: '昵称', dataIndex: 'nickname', key: 'nickname' },
          {
            title: '今日额度',
            key: 'quota',
            width: 210,
            render: (_: unknown, user: UserData) => (
              <Space size={8}>
                <span>
                  <strong>{user.today_generation_remaining}</strong>
                  <span style={{ color: 'var(--admin-text-secondary)' }}>
                    {' '}/ {user.effective_daily_generation_limit}
                  </span>
                </span>
                <Tag color={user.inherits_system_limit ? 'default' : 'blue'}>
                  {user.inherits_system_limit ? '系统' : '专属'}
                </Tag>
                <Button
                  type="text"
                  size="small"
                  icon={<EditOutlined />}
                  onClick={() => openQuotaEditor(user)}
                  aria-label="编辑用户额度"
                />
              </Space>
            ),
          },
          { title: '注册时间', dataIndex: 'created_at', key: 'created_at', width: 180,
            render: (v: string) => {
              const d = new Date(v);
              return `${d.getFullYear()}/${String(d.getMonth()+1).padStart(2,'0')}/${String(d.getDate()).padStart(2,'0')} ${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`;
            },
          },
          { title: '启用', key: 'enabled', width: 60,
            render: (_: any, r: UserData) => (
              <Popconfirm
                title={r.is_active ? '确认禁用该用户？' : '确认启用该用户？'}
                onConfirm={() => handleToggleActive(r)}
                okText="确认"
                cancelText="取消"
              >
                <Switch size="small" checked={r.is_active === 1} />
              </Popconfirm>
            ),
          },
          { title: '操作', key: 'actions', width: 80,
            render: (_: any, r: UserData) => (
              <Popconfirm title={`删除用户 ${r.email}？相关数据将被级联删除`} onConfirm={() => handleDelete(r.id)} okText="删除" cancelText="取消">
                <Button size="small" danger icon={<DeleteOutlined />}></Button>
              </Popconfirm>
            ),
          },
        ]}
      />

      <Modal
        title="设置用户每日额度"
        open={!!quotaTarget}
        onCancel={() => setQuotaTarget(null)}
        onOk={saveQuota}
        confirmLoading={quotaSaving}
        okText="保存"
        cancelText="取消"
      >
        <Space direction="vertical" size="middle" style={{ width: '100%' }}>
          <div>
            <Typography.Text strong>{quotaTarget?.nickname}</Typography.Text>
            <Typography.Text type="secondary"> · {quotaTarget?.email}</Typography.Text>
          </div>
          <Typography.Text type="secondary">
            当前今日已使用 {quotaTarget?.today_generation_used ?? 0} 次。留空时继承系统设置中的免费用户每日额度。
          </Typography.Text>
          <InputNumber
            min={0}
            max={100000}
            precision={0}
            value={quotaValue}
            onChange={value => setQuotaValue(value === null ? null : Number(value))}
            placeholder={`继承系统额度（当前 ${quotaTarget?.effective_daily_generation_limit ?? 0}）`}
            style={{ width: '100%' }}
            addonAfter="次 / 天"
          />
          <Button onClick={() => setQuotaValue(null)} disabled={quotaValue === null}>
            恢复系统默认
          </Button>
        </Space>
      </Modal>
    </div>
  );
}
