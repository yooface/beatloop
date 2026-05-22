import { useState, useEffect, useCallback } from 'react';
import { observer } from 'mobx-react-lite';
import { Button, Avatar, Card, Table, Modal, Input, Select, Popconfirm, message, Tag } from 'antd';
const { confirm } = Modal;
import { UserOutlined, MailOutlined, LogoutOutlined, HistoryOutlined, PlusOutlined, EditOutlined, DeleteOutlined } from '@ant-design/icons';
import { userStore } from '../stores';
import { aiStore } from '../stores/ai.store';
import { useNavigate } from 'react-router-dom';
import type { ModelOption } from '../stores/ai.store';
import './Settings.scss';

const PROVIDERS = [
  { value: 'claude', label: 'Claude (Anthropic)' },
  { value: 'openai', label: 'OpenAI (GPT)' },
  { value: 'compatible', label: '兼容接口 (DeepSeek / Ollama / 通义)' },
];

interface ModelForm {
  name: string;
  provider: string;
  model_id: string;
  api_key: string;
  endpoint_url: string;
}

const emptyForm: ModelForm = { name: '', provider: 'compatible', model_id: '', api_key: '', endpoint_url: '' };

const Settings = observer(function Settings() {
  const navigate = useNavigate();
  const [userModels, setUserModels] = useState<ModelOption[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState<ModelForm>(emptyForm);
  const [saving, setSaving] = useState(false);

  const loadUserModels = useCallback(async () => {
    try {
      const resp = await fetch('/api/models', { headers: userStore.authHeaders });
      const data = await resp.json();
      setUserModels((data.models || []).filter((m: ModelOption) => m.source === 'user'));
    } catch { /* */ }
  }, []);

  useEffect(() => {
    if (userStore.isLoggedIn) loadUserModels();
  }, [loadUserModels]);

  const openAdd = () => {
    setEditingId(null);
    setForm(emptyForm);
    setModalOpen(true);
  };

  const openEdit = (m: ModelOption) => {
    // Fetch user model details from the list only stores public info
    // We need to load full data - server GET returns just public fields
    // So we pre-fill name/provider/model_id from our list
    setEditingId(m.id);
    setForm({ name: m.name, provider: m.provider, model_id: m.model_id, api_key: '', endpoint_url: '' });
    setModalOpen(true);
  };

  const handleSave = async () => {
    if (!form.name || !form.model_id || !form.api_key) {
      message.warning('名称、模型ID、API Key 为必填'); return;
    }
    setSaving(true);
    try {
      if (editingId) {
        const body: Record<string, string> = { name: form.name, provider: form.provider, model_id: form.model_id };
        if (form.api_key) body.api_key = form.api_key;
        if (form.endpoint_url) body.endpoint_url = form.endpoint_url;
        await fetch(`/api/models/${editingId}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json', ...userStore.authHeaders },
          body: JSON.stringify(body),
        });
        message.success('模型已更新');
      } else {
        await fetch('/api/models', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', ...userStore.authHeaders },
          body: JSON.stringify(form),
        });
        message.success('模型已添加');
      }
      setModalOpen(false);
      loadUserModels();
      aiStore.loadModels(); // Refresh global model list
    } catch (e: any) {
      message.error(e.message || '操作失败');
    }
    setSaving(false);
  };

  const handleDelete = async (id: number) => {
    try {
      await fetch(`/api/models/${id}`, {
        method: 'DELETE',
        headers: userStore.authHeaders,
      });
      message.success('模型已删除');
      loadUserModels();
      aiStore.loadModels();
    } catch (e: any) {
      message.error(e.message || '删除失败');
    }
  };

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

      {/* Custom Models Section */}
      <div className="settings-section">
        <div className="settings-section__header">
          <h2 className="settings-section__title">我的模型</h2>
          <Button type="primary" size="small" icon={<PlusOutlined />} onClick={openAdd}>添加模型</Button>
        </div>

        {userModels.length === 0 ? (
          <div className="settings-section__empty">
            暂无自定义模型，点击「添加模型」配置你自己的 AI 接口
          </div>
        ) : (
          <Table<ModelOption>
            dataSource={userModels}
            rowKey="id"
            pagination={false}
            size="small"
            className="models-table"
            columns={[
              { title: '名称', dataIndex: 'name', key: 'name',
                render: (v: string) => <span style={{ color: '#fff' }}>{v}</span> },
              { title: '提供商', dataIndex: 'provider', key: 'provider', width: 100,
                render: (v: string) => (
                  <Tag color={v === 'claude' ? 'orange' : v === 'openai' ? 'green' : 'blue'}>
                    {v === 'claude' ? 'Claude' : v === 'openai' ? 'OpenAI' : '兼容'}
                  </Tag>
                ),
              },
              { title: '模型 ID', dataIndex: 'model_id', key: 'model_id', ellipsis: true,
                render: (v: string) => <span style={{ color: '#999', fontSize: 13 }}>{v}</span> },
              { title: '操作', key: 'actions', width: 100,
                render: (_: any, r: ModelOption) => (
                  <div style={{ display: 'flex', gap: 4 }}>
                    <Button size="small" type="text" icon={<EditOutlined />} onClick={() => openEdit(r)} />
                    <Popconfirm title="删除此模型？" onConfirm={() => handleDelete(r.id)} okText="删除" cancelText="取消">
                      <Button size="small" type="text" danger icon={<DeleteOutlined />} />
                    </Popconfirm>
                  </div>
                ),
              },
            ]}
          />
        )}
      </div>

      <div className="settings-actions">
        <Card hoverable className="settings-actions__item" onClick={() => navigate('/history')}>
          <HistoryOutlined style={{ fontSize: 24, color: '#1DB954' }} />
          <div>
            <div className="settings-actions__title">生成历史</div>
            <div className="settings-actions__desc">查看和回放所有 Beat 记录</div>
          </div>
        </Card>

        <Card hoverable className="settings-actions__item settings-actions__item--danger"
          onClick={() => {
            confirm({
              title: '确认退出登录？',
              content: '退出后需要重新登录才能使用完整功能',
              okText: '退出',
              cancelText: '取消',
              okButtonProps: { danger: true },
              onOk: () => { userStore.logout(); navigate('/'); },
            });
          }}>
          <LogoutOutlined style={{ fontSize: 24, color: '#E74C3C' }} />
          <div>
            <div className="settings-actions__title" style={{ color: '#E74C3C' }}>退出登录</div>
            <div className="settings-actions__desc">注销当前账号</div>
          </div>
        </Card>
      </div>

      {/* Add/Edit Model Modal */}
      <Modal
        title={editingId ? '编辑模型' : '添加模型'}
        open={modalOpen}
        onCancel={() => setModalOpen(false)}
        onOk={handleSave}
        confirmLoading={saving}
        okText="保存"
        cancelText="取消"
        destroyOnClose
      >
        <div className="model-form">
          <div className="model-form__field">
            <label>提供商</label>
            <Select value={form.provider} onChange={v => setForm({ ...form, provider: v })}
              options={PROVIDERS} style={{ width: '100%' }} />
          </div>
          <div className="model-form__field">
            <label>模型名称</label>
            <Input placeholder="如：我的 DeepSeek" value={form.name}
              onChange={e => setForm({ ...form, name: e.target.value })} />
          </div>
          <div className="model-form__field">
            <label>模型 ID</label>
            <Input placeholder="如：deepseek-chat" value={form.model_id}
              onChange={e => setForm({ ...form, model_id: e.target.value })} />
          </div>
          <div className="model-form__field">
            <label>API Key</label>
            <Input.Password placeholder="sk-..." value={form.api_key}
              onChange={e => setForm({ ...form, api_key: e.target.value })} />
          </div>
          {form.provider === 'compatible' && (
            <div className="model-form__field">
              <label>Endpoint URL</label>
              <Input placeholder="https://api.deepseek.com/v1/chat/completions" value={form.endpoint_url}
                onChange={e => setForm({ ...form, endpoint_url: e.target.value })} />
            </div>
          )}
        </div>
      </Modal>
    </div>
  );
});

export default Settings;
