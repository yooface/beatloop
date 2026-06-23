import { useState, useEffect } from 'react';
import { Table, Button, Modal, Input, Select, Switch, Tag, Popconfirm, message, Space } from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined, StarOutlined } from '@ant-design/icons';
import { fetchAllModels, createModel, updateModel, deleteModel, setDefaultModel, type ModelData } from '../services/admin-api';
import './ModelManager.scss';

const PROVIDERS = [
  { value: 'claude', label: 'Claude (Anthropic)' },
  { value: 'openai', label: 'OpenAI (GPT)' },
  { value: 'compatible', label: '兼容接口' },
];

const emptyForm: Partial<ModelData> = {
  name: '', provider: 'compatible', model_id: '', api_key: '', endpoint_url: '',
  is_active: 1, is_default: 0, sort_order: 0,
};

export default function ModelManager() {
  const [models, setModels] = useState<ModelData[]>([]);
  const [loading, setLoading] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState<Partial<ModelData>>(emptyForm);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const data = await fetchAllModels();
      setModels(data.models);
    } catch { /* */ }
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const openAdd = () => {
    setEditingId(null);
    setForm(emptyForm);
    setModalOpen(true);
  };

  const openEdit = (m: ModelData) => {
    setEditingId(m.id);
    setForm({ ...m, api_key: '' });
    setModalOpen(true);
  };

  const handleSave = async () => {
    if (!form.name || !form.provider || !form.model_id || (!editingId && !form.api_key)) {
      message.warning('名称、提供商、模型ID、API Key 为必填'); return;
    }
    setSaving(true);
    try {
      if (editingId) {
        const payload = { ...form };
        if (!payload.api_key) delete payload.api_key;
        await updateModel(editingId, payload);
        message.success('模型已更新');
      } else {
        await createModel(form);
        message.success('模型已添加');
      }
      setModalOpen(false);
      load();
    } catch (e: any) {
      message.error(e.message || '操作失败');
    }
    setSaving(false);
  };

  const handleDelete = async (id: number) => {
    await deleteModel(id);
    message.success('已删除');
    load();
  };

  const handleSetDefault = async (id: number) => {
    await setDefaultModel(id);
    message.success('已设为默认模型');
    load();
  };

  const handleToggleActive = async (m: ModelData) => {
    await updateModel(m.id, { is_active: m.is_active ? 0 : 1 });
    load();
  };

  return (
    <div className="model-manager">
      <div className="admin-page-header">
        <div className="admin-page-header__heading">
          <h2 className="admin-page-header__title">模型管理</h2>
          <span className="admin-page-header__meta">{models.length} 个模型</span>
        </div>
        <div className="admin-page-header__actions">
          <Button type="primary" icon={<PlusOutlined />} onClick={openAdd}>新增模型</Button>
        </div>
      </div>

      <Table<ModelData>
        dataSource={models}
        rowKey="id"
        loading={loading}
        size="middle"
        pagination={false}
        columns={[
          { title: 'ID', dataIndex: 'id', key: 'id', width: 60 },
          { title: '名称', dataIndex: 'name', key: 'name' },
          { title: '提供商', dataIndex: 'provider', key: 'provider', width: 100,
            render: (v: string) => (
              <Tag color={v === 'claude' ? 'orange' : v === 'openai' ? 'green' : 'blue'}>
                {v === 'claude' ? 'Claude' : v === 'openai' ? 'OpenAI' : '兼容'}
              </Tag>
            ),
          },
          { title: '模型 ID', dataIndex: 'model_id', key: 'model_id', ellipsis: true },
          { title: 'API Key', dataIndex: 'api_key', key: 'api_key', width: 140, ellipsis: true,
            render: (_: string, record: ModelData) => <span style={{ color: 'var(--admin-text-tertiary)', fontSize: 12 }}>{record.api_key_masked || '已保存'}</span> },
          { title: 'Endpoint', dataIndex: 'endpoint_url', key: 'endpoint_url', width: 120, ellipsis: true,
            render: (v: string) => v ? <span style={{ color: 'var(--admin-text-tertiary)', fontSize: 12 }}>{new URL(v).hostname}</span> : <span style={{ color: 'var(--admin-text-tertiary)' }}>—</span> },
          { title: '默认', dataIndex: 'is_default', key: 'is_default', width: 60,
            render: (v: number) => v ? <Tag color="green">默认</Tag> : null },
          { title: '启用', dataIndex: 'is_active', key: 'is_active', width: 60,
            render: (v: number, r: ModelData) => (
              <Switch size="small" checked={v === 1} onChange={() => handleToggleActive(r)} />
            ),
          },
          { title: '操作', key: 'actions', width: 160,
            render: (_: any, r: ModelData) => (
              <Space size={0}>
                <Button size="small" type="text" icon={<EditOutlined />} onClick={() => openEdit(r)} />
                {!r.is_default && (
                  <Button size="small" type="text" icon={<StarOutlined />} onClick={() => handleSetDefault(r.id)}
                    title="设为默认" style={{ color: '#faad14' }} />
                )}
                <Popconfirm title="删除此模型？" onConfirm={() => handleDelete(r.id)} okText="删除" cancelText="取消">
                  <Button size="small" type="text" danger icon={<DeleteOutlined />} />
                </Popconfirm>
              </Space>
            ),
          },
        ]}
      />

      <Modal
        title={editingId ? '编辑模型' : '新增模型'}
        open={modalOpen}
        onCancel={() => setModalOpen(false)}
        onOk={handleSave}
        confirmLoading={saving}
        okText="保存"
        cancelText="取消"
        destroyOnClose
        width={480}
      >
        <div className="model-form">
          <div className="model-form__field">
            <label>提供商</label>
            <Select value={form.provider} onChange={v => setForm({ ...form, provider: v })}
              options={PROVIDERS} style={{ width: '100%' }} />
          </div>
          <div className="model-form__field">
            <label>显示名称</label>
            <Input placeholder="如：Claude Sonnet 4" value={form.name}
              onChange={e => setForm({ ...form, name: e.target.value })} />
          </div>
          <div className="model-form__field">
            <label>模型 ID</label>
            <Input placeholder="如：claude-sonnet-4-20250514" value={form.model_id}
              onChange={e => setForm({ ...form, model_id: e.target.value })} />
          </div>
          <div className="model-form__field">
            <label>API Key</label>
            <Input.Password placeholder={editingId ? '留空则不修改' : 'sk-ant-... 或 sk-...'} value={form.api_key}
              onChange={e => setForm({ ...form, api_key: e.target.value })} />
          </div>
          <div className="model-form__field">
            <label>Endpoint URL（兼容接口时填写）</label>
            <Input placeholder="https://api.deepseek.com/v1/chat/completions" value={form.endpoint_url}
              onChange={e => setForm({ ...form, endpoint_url: e.target.value })} />
          </div>
          <div className="model-form__row">
            <div className="model-form__field">
              <label>排序</label>
              <Input type="number" value={form.sort_order || 0}
                onChange={e => setForm({ ...form, sort_order: parseInt(e.target.value) || 0 })} />
            </div>
            <div className="model-form__field model-form__field--auto">
              <label>状态</label>
              <Switch checked={form.is_active === 1} onChange={v => setForm({ ...form, is_active: v ? 1 : 0 })} />
            </div>
          </div>
        </div>
      </Modal>
    </div>
  );
}
