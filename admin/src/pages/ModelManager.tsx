import { useEffect, useState } from 'react';
import { Table, Button, Modal, Input, Select, Tag, Popconfirm, message, Space, Alert, Divider } from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined, StarOutlined, ExperimentOutlined } from '@ant-design/icons';
import PageBackButton from '../../../client/src/components/layout/PageBackButton';
import {
  fetchAllModels,
  createModel,
  updateModel,
  deleteModel,
  setDefaultModel,
  testModel,
  fetchProviderCatalog,
  discoverProviderModels,
  type ModelData,
  type ModelTestResult,
  type ProviderCatalogData,
} from '../services/admin-api';
import './ModelManager.scss';

const emptyForm: Partial<ModelData> = {
  name: '', provider: 'compatible', model_id: '', api_key: '', endpoint_url: '',
  api_protocol: 'chat_completions', is_active: 1, is_default: 0, sort_order: 0,
};

function getEndpointHost(endpoint?: string) {
  if (!endpoint) return '—';
  try { return new URL(endpoint).hostname; } catch { return endpoint; }
}

export default function ModelManager() {
  const [models, setModels] = useState<ModelData[]>([]);
  const [loading, setLoading] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState<Partial<ModelData>>(emptyForm);
  const [saving, setSaving] = useState(false);
  const [testingId, setTestingId] = useState<number | null>(null);
  const [testResult, setTestResult] = useState<ModelTestResult | null>(null);
  const [catalog, setCatalog] = useState<ProviderCatalogData[]>([]);
  const [providerId, setProviderId] = useState('');
  const [discoveredModels, setDiscoveredModels] = useState<string[]>([]);
  const [modelDiscoveryNotice, setModelDiscoveryNotice] = useState('');
  const [discovering, setDiscovering] = useState(false);
  const [showAdvanced, setShowAdvanced] = useState(false);

  const load = async () => {
    setLoading(true);
    try { setModels((await fetchAllModels()).models); } catch { /* 请求失败时保留当前列表 */ }
    setLoading(false);
  };

  useEffect(() => {
    void load();
    fetchProviderCatalog().then(data => setCatalog(data.providers)).catch(() => undefined);
  }, []);

  const selectedProvider = catalog.find(item => item.id === providerId);
  const isLocalAgent = selectedProvider?.requiresApiKey === false;

  const openAdd = () => {
    setEditingId(null);
    setForm({ ...emptyForm, is_default: models.length === 0 ? 1 : 0 });
    setProviderId('');
    setDiscoveredModels([]);
    setModelDiscoveryNotice('');
    setShowAdvanced(false);
    setModalOpen(true);
  };

  const openEdit = (model: ModelData) => {
    setEditingId(model.id);
    setForm({ ...model, api_key: '' });
    setProviderId('');
    setDiscoveredModels(model.model_id ? [model.model_id] : []);
    setModelDiscoveryNotice('已保存的连接可直接编辑；如需切换厂商，建议新建连接。');
    setShowAdvanced(true);
    setModalOpen(true);
  };

  const handleProviderChange = (value: string) => {
    setProviderId(value);
    setDiscoveredModels([]);
    setModelDiscoveryNotice('');
    const item = catalog.find(entry => entry.id === value);
    if (!item) return;
    setForm(current => ({
      ...current,
      name: item.name,
      provider: item.provider,
      endpoint_url: item.endpoint,
      api_protocol: item.apiProtocol,
      model_id: '',
    }));
  };

  const handleDiscoverModels = async () => {
    if (!selectedProvider || (!isLocalAgent && !form.api_key?.trim())) {
      message.warning(isLocalAgent ? '请先选择本机 Agent' : '请先选择厂商并填写 API Key');
      return;
    }
    setDiscovering(true);
    try {
      const result = await discoverProviderModels(selectedProvider.id, form.api_key?.trim() || '');
      setDiscoveredModels(result.models);
      setModelDiscoveryNotice(result.notice || (result.source === 'remote'
        ? `已从 ${selectedProvider.name} 获取 ${result.models.length} 个可用模型。`
        : '已展示常用模型。'));
      if (result.models.length === 1) setForm(current => ({ ...current, model_id: result.models[0] }));
    } catch (error) {
      message.error(error instanceof Error ? error.message : '获取模型失败');
    } finally {
      setDiscovering(false);
    }
  };

  const handleSave = async () => {
    if (!form.name || !form.provider || !form.model_id || (!editingId && !isLocalAgent && !form.api_key)) {
      message.warning(isLocalAgent ? '请先选择本机 Agent 并选择模型' : '请先选择厂商、填写 API Key 并选择模型');
      return;
    }
    setSaving(true);
    try {
      if (editingId) {
        const payload = { ...form };
        if (!payload.api_key) delete payload.api_key;
        await updateModel(editingId, payload);
        message.success('API 连接已更新');
      } else {
        await createModel({ ...form, name: form.name || `${selectedProvider?.name || 'API'} · ${form.model_id}` });
        message.success('API 连接已添加');
      }
      setModalOpen(false);
      void load();
    } catch (error) {
      message.error(error instanceof Error ? error.message : '操作失败');
    } finally {
      setSaving(false);
    }
  };

  const handleTest = async (model: ModelData) => {
    setTestingId(model.id);
    try {
      const result = await testModel(model.id);
      setTestResult(result);
      if (result.ok) message.success(`模型连接成功，耗时 ${result.elapsedMs} ms`);
      else message.error('模型测试失败，详细错误已展开');
    } catch (error) {
      setTestResult({
        ok: false, modelId: model.id, name: model.name, provider: model.provider,
        configuredModel: model.model_id, configuredEndpoint: model.endpoint_url || null,
        apiProtocol: model.api_protocol || 'chat_completions', apiKey: model.api_key_masked || '已保存', elapsedMs: 0,
        error: { message: error instanceof Error ? error.message : String(error), note: '请求未能到达模型测试接口或接口返回了非预期响应。' },
      });
      message.error('模型测试请求失败');
    } finally { setTestingId(null); }
  };

  return (
    <div className="model-manager">
      <div className="admin-page-header">
        <div className="admin-page-header__heading">
          <PageBackButton />
          <div className="admin-page-header__copy">
            <h2 className="admin-page-header__title">API 设置</h2>
            <span className="admin-page-header__meta">选择厂商、填入 API Key、获取模型即可。Key 仅保存在本机。</span>
          </div>
        </div>
        <div className="admin-page-header__actions">
          <Button type="primary" icon={<PlusOutlined />} onClick={openAdd}>添加 API 连接</Button>
        </div>
      </div>

      <Table<ModelData>
        dataSource={models} rowKey="id" loading={loading} size="middle" pagination={false}
        columns={[
          { title: '名称', dataIndex: 'name', key: 'name' },
          { title: '提供商', dataIndex: 'provider', key: 'provider', width: 100, render: (value: string) => <Tag color={value === 'claude' ? 'orange' : value === 'openai' ? 'green' : 'blue'}>{value === 'claude' ? 'Claude' : value === 'openai' ? 'OpenAI' : '兼容'}</Tag> },
          { title: '模型 ID', dataIndex: 'model_id', key: 'model_id', ellipsis: true },
          { title: '协议', dataIndex: 'api_protocol', key: 'api_protocol', width: 110, render: (value: ModelData['api_protocol'], record: ModelData) => record.provider === 'compatible' ? <Tag>{value === 'responses' ? 'Responses' : 'Chat'}</Tag> : null },
          { title: 'API Key', dataIndex: 'api_key', key: 'api_key', width: 140, ellipsis: true, render: (_value: string, record: ModelData) => <span style={{ color: 'var(--admin-text-tertiary)', fontSize: 12 }}>{record.api_key_masked || '已保存'}</span> },
          { title: 'Endpoint', dataIndex: 'endpoint_url', key: 'endpoint_url', width: 120, ellipsis: true, render: (value: string) => <span style={{ color: 'var(--admin-text-tertiary)', fontSize: 12 }}>{getEndpointHost(value)}</span> },
          { title: '当前使用', dataIndex: 'is_default', key: 'is_default', width: 88, render: (value: number) => value ? <Tag color="green">当前</Tag> : null },
          { title: '操作', key: 'actions', width: 200, render: (_value: unknown, record: ModelData) => <Space size={0}>
            <Button size="small" type="text" icon={<ExperimentOutlined />} loading={testingId === record.id} onClick={() => void handleTest(record)} title="测试模型配置" />
            <Button size="small" type="text" icon={<EditOutlined />} onClick={() => openEdit(record)} />
            {!record.is_default && <Button size="small" type="text" icon={<StarOutlined />} onClick={() => { void setDefaultModel(record.id).then(() => { message.success('已设为当前使用的连接'); return load(); }); }} title="设为当前使用" style={{ color: '#faad14' }} />}
            <Popconfirm title="删除此模型？" onConfirm={() => { void deleteModel(record.id).then(() => { message.success('已删除'); return load(); }); }} okText="删除" cancelText="取消"><Button size="small" type="text" danger icon={<DeleteOutlined />} /></Popconfirm>
          </Space> },
        ]}
      />

      <Modal title={editingId ? '编辑 API 连接' : '添加 API 连接'} open={modalOpen} onCancel={() => setModalOpen(false)} onOk={() => void handleSave()} confirmLoading={saving} okText="保存" cancelText="取消" destroyOnClose width={560}>
        <div className="model-form">
          <div className="model-form__field">
            <label>选择厂商</label>
            <Select value={providerId || undefined} placeholder={editingId ? '当前连接（如需换厂商，请新建）' : '选择一个厂商'} onChange={handleProviderChange} disabled={Boolean(editingId)} options={['国内', '国外'].map(region => ({ label: region, options: catalog.filter(item => item.region === region).map(item => ({ value: item.id, label: item.name })) }))} />
            {selectedProvider && <span className="model-form__hint">{selectedProvider.helpText}</span>}
          </div>
          <div className="model-form__field">
            <label>{isLocalAgent ? '本机登录状态' : 'API Key'}</label>
            {isLocalAgent
              ? <div className="model-form__local-agent">将调用本机已登录的 Codex CLI；不会保存 API Key。</div>
              : <Input.Password placeholder={editingId ? '留空则不修改' : selectedProvider?.apiKeyPlaceholder || '选择厂商后填写 API Key'} value={form.api_key} onChange={event => setForm({ ...form, api_key: event.target.value })} />}
          </div>
          {!editingId && <div className="model-form__discover"><Button type="primary" onClick={() => void handleDiscoverModels()} loading={discovering} disabled={!providerId || (!isLocalAgent && !form.api_key)}>获取可用模型</Button><span>{isLocalAgent ? '检测并使用本机 Agent 的默认模型。' : '系统优先从厂商读取模型列表。'}</span></div>}
          <div className="model-form__field">
            <label>选择模型</label>
            <Select showSearch allowClear placeholder={discoveredModels.length ? '请选择一个模型' : '填写 Key 后点击“获取可用模型”'} value={form.model_id || undefined} onChange={value => setForm({ ...form, model_id: value || '' })} options={discoveredModels.map(model => ({ value: model, label: model }))} notFoundContent="暂未获取模型" />
            {modelDiscoveryNotice && <span className="model-form__hint">{modelDiscoveryNotice}</span>}
          </div>
          <Divider plain className="model-form__advanced-divider"><Button type="link" size="small" onClick={() => setShowAdvanced(value => !value)}>{showAdvanced ? '收起高级设置' : '高级设置（自定义接口）'}</Button></Divider>
          {showAdvanced && <>
            <div className="model-form__field"><label>显示名称</label><Input placeholder="默认使用厂商名称" value={form.name} onChange={event => setForm({ ...form, name: event.target.value })} /></div>
            <div className="model-form__field"><label>Endpoint URL</label><Input value={form.endpoint_url} onChange={event => setForm({ ...form, endpoint_url: event.target.value })} /></div>
            <div className="model-form__field"><label>API 协议</label><Select value={form.api_protocol || 'chat_completions'} onChange={value => setForm({ ...form, api_protocol: value })} options={[{ value: 'chat_completions', label: 'Chat Completions' }, { value: 'responses', label: 'Responses API' }]} /></div>
          </>}
        </div>
      </Modal>

      <Modal title={`模型测试：${testResult?.name || ''}`} open={!!testResult} onCancel={() => setTestResult(null)} footer={<Button onClick={() => setTestResult(null)}>关闭</Button>} width={820} destroyOnClose>
        {testResult && <Space direction="vertical" size="middle" style={{ width: '100%' }}><Alert type={testResult.ok ? (testResult.responseWarning ? 'warning' : 'success') : 'error'} showIcon message={testResult.ok ? '模型连接成功' : '模型连接失败'} description={`Provider: ${testResult.provider} · Model: ${testResult.configuredModel} · 耗时: ${testResult.elapsedMs} ms${testResult.responseWarning ? ` · ${testResult.responseWarning}` : ''}`} /><pre className="model-test-result">{JSON.stringify(testResult, null, 2)}</pre></Space>}
      </Modal>
    </div>
  );
}
