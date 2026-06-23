import { useState, useEffect } from 'react';
import { Table, Button, Modal, Input, Select, Switch, Tag, Popconfirm, message, Space, Alert } from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined, StarOutlined, ExperimentOutlined } from '@ant-design/icons';
import {
  fetchAllModels,
  createModel,
  updateModel,
  deleteModel,
  setDefaultModel,
  testModel,
  type ModelData,
  type ModelTestResult,
} from '../services/admin-api';
import './ModelManager.scss';

const PROVIDERS = [
  { value: 'claude', label: 'Claude (Anthropic)' },
  { value: 'openai', label: 'OpenAI (GPT)' },
  { value: 'compatible', label: '兼容接口' },
];

const emptyForm: Partial<ModelData> = {
  name: '', provider: 'compatible', model_id: '', api_key: '', endpoint_url: '',
  api_protocol: 'chat_completions',
  is_active: 1, is_default: 0, sort_order: 0,
};

export default function ModelManager() {
  const [models, setModels] = useState<ModelData[]>([]);
  const [loading, setLoading] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState<Partial<ModelData>>(emptyForm);
  const [saving, setSaving] = useState(false);
  const [testingId, setTestingId] = useState<number | null>(null);
  const [testResult, setTestResult] = useState<ModelTestResult | null>(null);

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

  const handleTest = async (model: ModelData) => {
    setTestingId(model.id);
    try {
      const result = await testModel(model.id);
      setTestResult(result);
      if (result.ok) message.success(`模型连接成功，耗时 ${result.elapsedMs} ms`);
      else message.error('模型测试失败，详细错误已展开');
    } catch (error: any) {
      setTestResult({
        ok: false,
        modelId: model.id,
        name: model.name,
        provider: model.provider,
        configuredModel: model.model_id,
        configuredEndpoint: model.endpoint_url || null,
        apiProtocol: model.api_protocol || 'chat_completions',
        apiKey: model.api_key_masked || '已保存',
        elapsedMs: 0,
        error: {
          message: error?.message || String(error),
          note: '请求未能到达模型测试接口或接口返回了非预期响应。',
        },
      });
      message.error('模型测试请求失败');
    } finally {
      setTestingId(null);
    }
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
          { title: '协议', dataIndex: 'api_protocol', key: 'api_protocol', width: 110,
            render: (v: ModelData['api_protocol'], record: ModelData) => record.provider === 'compatible'
              ? <Tag>{v === 'responses' ? 'Responses' : 'Chat'}</Tag>
              : null },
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
          { title: '操作', key: 'actions', width: 200,
            render: (_: any, r: ModelData) => (
              <Space size={0}>
                <Button
                  size="small"
                  type="text"
                  icon={<ExperimentOutlined />}
                  loading={testingId === r.id}
                  onClick={() => handleTest(r)}
                  title="测试模型配置"
                />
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
            <Input
              placeholder={form.api_protocol === 'responses'
                ? 'https://example.com 或完整的 /responses 地址'
                : 'https://api.deepseek.com 或完整的 /chat/completions 地址'}
              value={form.endpoint_url}
              onChange={e => setForm({ ...form, endpoint_url: e.target.value })} />
          </div>
          {form.provider === 'compatible' && (
            <div className="model-form__field">
              <label>API 协议</label>
              <Select
                value={form.api_protocol || 'chat_completions'}
                onChange={v => setForm({ ...form, api_protocol: v })}
                options={[
                  { value: 'chat_completions', label: 'Chat Completions' },
                  { value: 'responses', label: 'Responses API' },
                ]}
                style={{ width: '100%' }}
              />
            </div>
          )}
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

      <Modal
        title={`模型测试：${testResult?.name || ''}`}
        open={!!testResult}
        onCancel={() => setTestResult(null)}
        footer={<Button onClick={() => setTestResult(null)}>关闭</Button>}
        width={820}
        destroyOnClose
      >
        {testResult && (
          <Space direction="vertical" size="middle" style={{ width: '100%' }}>
            <Alert
              type={testResult.ok ? 'success' : 'error'}
              showIcon
              message={testResult.ok ? '模型连接成功' : '模型连接失败'}
              description={`Provider: ${testResult.provider} · Model: ${testResult.configuredModel} · 耗时: ${testResult.elapsedMs} ms`}
            />
            <pre className="model-test-result">
              {JSON.stringify(testResult, null, 2)}
            </pre>
          </Space>
        )}
      </Modal>
    </div>
  );
}
