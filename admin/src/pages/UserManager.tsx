import { useState, useEffect } from 'react';
import { Table, Button, Popconfirm, Switch, message } from 'antd';
import { DeleteOutlined } from '@ant-design/icons';
import { fetchAllUsers, updateUser, deleteUser, type UserData } from '../services/admin-api';

export default function UserManager() {
  const [users, setUsers] = useState<UserData[]>([]);
  const [loading, setLoading] = useState(false);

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

  return (
    <div className="model-manager">
      <div className="model-manager__header">
        <div>
          <h2>用户管理</h2>
          <p className="model-manager__count">{users.length} 个用户</p>
        </div>
      </div>

      <Table<UserData>
        dataSource={users}
        rowKey="id"
        loading={loading}
        size="middle"
        pagination={false}
        columns={[
          { title: 'ID', dataIndex: 'id', key: 'id', width: 60 },
          { title: '邮箱', dataIndex: 'email', key: 'email' },
          { title: '昵称', dataIndex: 'nickname', key: 'nickname' },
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
    </div>
  );
}
