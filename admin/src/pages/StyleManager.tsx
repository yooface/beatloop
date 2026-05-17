import React, { useEffect, useState } from 'react';
import { Table, Tag, Button, Modal, Input, InputNumber, Select, message, Space } from 'antd';
import { EditOutlined } from '@ant-design/icons';
import { fetchAllStyles, updateStyle, type StyleData } from '../services/admin-api';

export default function StyleManager() {
  const [styles, setStyles] = useState<StyleData[]>([]);
  const [loading, setLoading] = useState(false);
  const [editing, setEditing] = useState<StyleData | null>(null);

  useEffect(() => {
    setLoading(true);
    fetchAllStyles()
      .then(data => setStyles(data.styles))
      .catch(() => message.error('加载失败'))
      .finally(() => setLoading(false));
  }, []);

  const handleSave = async (values: Partial<StyleData>) => {
    if (!editing) return;
    try {
      await updateStyle(editing.id, values);
      setStyles(prev => prev.map(s => s.id === editing.id ? { ...s, ...values } : s));
      message.success('已保存');
      setEditing(null);
    } catch {
      message.error('保存失败');
    }
  };

  const columns = [
    {
      title: '风格 ID', dataIndex: 'id', key: 'id',
      render: (id: string) => <Tag color="#1DB954">{id}</Tag>,
    },
    {
      title: '名称', dataIndex: 'name', key: 'name',
    },
    {
      title: '父风格', dataIndex: 'parent_style', key: 'parent_style',
      render: (s: string) => <Tag>{s}</Tag>,
    },
    {
      title: 'BPM', key: 'bpm',
      render: (_: any, r: StyleData) => `${r.bpm_default} (${r.bpm_min}-${r.bpm_max})`,
    },
    {
      title: 'Swing', dataIndex: 'swing', key: 'swing',
      render: (v: number) => `${Math.round(v * 100)}%`,
    },
    {
      title: '描述', dataIndex: 'description', key: 'description', ellipsis: true, width: 200,
    },
    {
      title: '操作', key: 'actions',
      render: (_: any, r: StyleData) => (
        <Button icon={<EditOutlined />} size="small" onClick={() => setEditing(r)}>编辑</Button>
      ),
    },
  ];

  return (
    <>
      <Table dataSource={styles} columns={columns} rowKey="id" loading={loading}
        pagination={false} scroll={{ x: 1000 }} />

      <Modal
        title={`编辑风格: ${editing?.name || ''}`}
        open={!!editing}
        onCancel={() => setEditing(null)}
        footer={null}
        width={700}
        destroyOnClose
      >
        {editing && (
          <EditForm initial={editing} onSave={handleSave} onCancel={() => setEditing(null)} />
        )}
      </Modal>
    </>
  );
}

function EditForm({ initial, onSave, onCancel }: {
  initial: StyleData;
  onSave: (v: Partial<StyleData>) => Promise<void>;
  onCancel: () => void;
}) {
  const [data, setData] = useState<Partial<StyleData>>({ ...initial });
  const [saving, setSaving] = useState(false);

  const fields: { label: string; key: keyof StyleData; type: 'text' | 'textarea' | 'number' }[] = [
    { label: '名称', key: 'name', type: 'text' },
    { label: '描述', key: 'description', type: 'textarea' },
    { label: '默认 BPM', key: 'bpm_default', type: 'number' },
    { label: '最小 BPM', key: 'bpm_min', type: 'number' },
    { label: '最大 BPM', key: 'bpm_max', type: 'number' },
    { label: 'Swing', key: 'swing', type: 'number' },
    { label: '和声特征', key: 'harmonic_character', type: 'textarea' },
    { label: '旋律特征', key: 'melodic_character', type: 'textarea' },
    { label: '贝斯特征', key: 'bass_character', type: 'textarea' },
    { label: '鼓组特征', key: 'drum_character', type: 'textarea' },
    { label: '制作建议', key: 'production_notes', type: 'textarea' },
  ];

  return (
    <Space direction="vertical" style={{ width: '100%' }} size="middle">
      {fields.map(f => (
        <div key={f.key}>
          <div style={{ marginBottom: 4, color: '#999', fontSize: 12 }}>{f.label}</div>
          {f.type === 'textarea' ? (
            <Input.TextArea
              value={(data as any)[f.key] || ''}
              onChange={e => setData(prev => ({ ...prev, [f.key]: e.target.value }))}
              rows={3}
            />
          ) : f.type === 'number' ? (
            <InputNumber
              value={(data as any)[f.key]}
              onChange={v => setData(prev => ({ ...prev, [f.key]: v }))}
              style={{ width: '100%' }}
              step={f.key === 'swing' ? 0.05 : 1}
            />
          ) : (
            <Input
              value={(data as any)[f.key] || ''}
              onChange={e => setData(prev => ({ ...prev, [f.key]: e.target.value }))}
            />
          )}
        </div>
      ))}
      <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
        <Button onClick={onCancel}>取消</Button>
        <Button type="primary" loading={saving} onClick={async () => { setSaving(true); await onSave(data); setSaving(false); }}>
          保存
        </Button>
      </div>
    </Space>
  );
}
