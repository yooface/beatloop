import React, { useEffect, useState } from 'react';
import { Card, Input, Button, Tag, Space, message, Row, Col } from 'antd';
import { SaveOutlined, ReloadOutlined } from '@ant-design/icons';
import { fetchAllPrompts, updatePrompt, type PromptTemplateData } from '../services/admin-api';

export default function PromptEditor() {
  const [prompts, setPrompts] = useState<PromptTemplateData[]>([]);
  const [editing, setEditing] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadPrompts();
  }, []);

  const loadPrompts = async () => {
    setLoading(true);
    try {
      const data = await fetchAllPrompts();
      setPrompts(data.prompts);
      // Init editing state
      const editState: Record<string, string> = {};
      data.prompts.forEach(p => { editState[p.id] = p.content; });
      setEditing(editState);
    } catch { message.error('加载 Prompt 失败'); }
    setLoading(false);
  };

  const handleSave = async (id: string) => {
    try {
      await updatePrompt(id, editing[id] || '');
      setPrompts(prev => prev.map(p => p.id === id ? { ...p, content: editing[id] || '' } : p));
      message.success(`已保存 ${id}`);
    } catch { message.error('保存失败'); }
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <span style={{ color: '#999' }}>管理 AI Prompt 模板，修改后实时生效</span>
        <Button icon={<ReloadOutlined />} onClick={loadPrompts} loading={loading}>刷新</Button>
      </div>

      <Row gutter={[16, 16]}>
        {prompts.map(p => (
          <Col key={p.id} span={24}>
            <Card
              title={
                <Space>
                  <span style={{ fontWeight: 600 }}>{p.name}</span>
                  <Tag>{p.id}</Tag>
                  <Tag color="blue">v{p.version}</Tag>
                </Space>
              }
              extra={
                <Button
                  type="primary"
                  icon={<SaveOutlined />}
                  onClick={() => handleSave(p.id)}
                >
                  保存
                </Button>
              }
            >
              <Input.TextArea
                value={editing[p.id] || ''}
                onChange={e => setEditing(prev => ({ ...prev, [p.id]: e.target.value }))}
                rows={16}
                style={{ fontFamily: 'monospace', fontSize: 13 }}
              />
              <div style={{ marginTop: 4, fontSize: 11, color: '#666' }}>
                {editing[p.id]?.length || 0} 字符 | 约 {Math.round((editing[p.id]?.length || 0) / 3.5)} tokens
              </div>
            </Card>
          </Col>
        ))}
      </Row>
    </div>
  );
}
