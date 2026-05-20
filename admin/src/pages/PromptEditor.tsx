import React, { useEffect, useState } from 'react';
import { Card, Input, Button, Tag, Space, message, Row, Col, Modal, Table, Popconfirm } from 'antd';
import { SaveOutlined, ReloadOutlined, HistoryOutlined } from '@ant-design/icons';
import { fetchAllPrompts, updatePrompt, fetchPromptVersions, activatePromptVersion, type PromptTemplateData, type PromptVersion } from '../services/admin-api';
import { authStore } from '../stores';
import './PromptEditor.scss';

export default function PromptEditor() {
  const [prompts, setPrompts] = useState<PromptTemplateData[]>([]);
  const [editing, setEditing] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [historyTarget, setHistoryTarget] = useState<PromptTemplateData | null>(null);
  const [versions, setVersions] = useState<PromptVersion[]>([]);
  const [viewContent, setViewContent] = useState<string | null>(null);
  const [versionsLoading, setVersionsLoading] = useState(false);

  useEffect(() => { loadPrompts(); }, []);

  const loadPrompts = async () => {
    setLoading(true);
    try {
      const data = await fetchAllPrompts();
      setPrompts(data.prompts);
      const s: Record<string, string> = {};
      data.prompts.forEach(p => { s[p.id] = p.content; });
      setEditing(s);
    } catch { message.error('加载 Prompt 失败'); }
    setLoading(false);
  };

  const handleSave = async (id: string) => {
    try {
      await updatePrompt(id, editing[id] || '');
      setPrompts(prev => prev.map(p => p.id === id ? { ...p, content: editing[id] || '', version: p.version + 1 } : p));
      message.success(`已保存 v${(prompts.find(p => p.id === id)?.version || 0) + 1}`);
    } catch { message.error('保存失败'); }
  };

  const openHistory = async (prompt: PromptTemplateData) => {
    setHistoryTarget(prompt);
    setVersionsLoading(true);
    try {
      const data = await fetchPromptVersions(prompt.id);
      setVersions(data.versions);
    } catch { message.error('加载版本历史失败'); }
    setVersionsLoading(false);
  };

  const handleDeleteVersion = async (promptId: string, versionId: number) => {
    try {
      await fetch(`/api/admin/prompts/${promptId}/versions/${versionId}`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json', 'x-admin-key': authStore.getKey() },
      });
      message.success('已删除');
      setVersions(prev => prev.filter(v => v.id !== versionId));
    } catch { message.error('删除失败'); }
  };

  const handleActivate = async (promptId: string, version: number) => {
    try {
      await activatePromptVersion(promptId, version);
      message.success(`已激活 v${version}`);
      setHistoryTarget(null);
      loadPrompts();
    } catch { message.error('激活失败'); }
  };

  const versionColumns = [
    { title: '版本', dataIndex: 'version', key: 'version', width: 80, render: (v: number) => <Tag color="blue">v{v}</Tag> },
    { title: '时间', dataIndex: 'created_at', key: 'time', width: 170, render: (v: string) => new Date(v).toLocaleString('zh-CN') },
    { title: '内容预览', dataIndex: 'content', key: 'preview', ellipsis: true, render: (v: string) => v.slice(0, 120).replace(/\n/g, ' ') },
    { title: '操作', key: 'actions', width: 170,
      render: (_: unknown, r: PromptVersion) => (
        <Space size="small">
          <Button size="small" type="link" onClick={() => setViewContent(r.content)}>查看</Button>
          <Popconfirm title={`激活 v${r.version}？当前内容将被覆盖`} onConfirm={() => handleActivate(r.prompt_id, r.version)} okText="激活" cancelText="取消">
            <Button size="small" type="link">使用</Button>
          </Popconfirm>
          <Popconfirm title={`删除 v${r.version}？不可恢复`} onConfirm={() => handleDeleteVersion(r.prompt_id, r.id)} okText="删除" cancelText="取消">
            <Button size="small" type="link" danger>删除</Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <div className="prompt-editor">
      <div className="prompt-editor__header">
        <span className="prompt-editor__hint">每次保存自动记录版本，可回退到历史版本</span>
        <Button icon={<ReloadOutlined />} onClick={loadPrompts} loading={loading}>刷新</Button>
      </div>
      <Row gutter={[16, 16]}>
        {prompts.map(p => (
          <Col key={p.id} span={24}>
            <Card title={<Space><span style={{ fontWeight: 600 }}>{p.name}</span><Tag>{p.id}</Tag><Tag color="blue">v{p.version}</Tag></Space>}
              extra={
                <Space>
                  <Button icon={<HistoryOutlined />} size="small" onClick={() => openHistory(p)}>版本历史</Button>
                  <Button type="primary" icon={<SaveOutlined />} onClick={() => handleSave(p.id)}>保存</Button>
                </Space>
              }>
              <Input.TextArea className="prompt-editor__textarea" value={editing[p.id] || ''}
                onChange={e => setEditing(prev => ({ ...prev, [p.id]: e.target.value }))} rows={16} />
              <div className="prompt-editor__meta">
                {editing[p.id]?.length || 0} 字符 · ~{Math.round((editing[p.id]?.length || 0) / 3.5)} tokens
              </div>
            </Card>
          </Col>
        ))}
      </Row>

      <Modal title={`${historyTarget?.name || ''} — 版本历史`} open={!!historyTarget} onCancel={() => setHistoryTarget(null)}
        footer={null} width="65%" destroyOnClose>
        <Table dataSource={versions} columns={versionColumns} rowKey="id" loading={versionsLoading}
          pagination={false} size="small" />
      </Modal>

      <Modal title="查看版本内容" open={!!viewContent} onCancel={() => setViewContent(null)} footer={null} width="65%">
        <Input.TextArea value={viewContent || ''} readOnly rows={20} style={{ fontFamily: 'monospace', fontSize: 13 }} />
      </Modal>
    </div>
  );
}
