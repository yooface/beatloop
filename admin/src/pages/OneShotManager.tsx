import React, { useEffect, useState } from 'react';
import { Table, Button, Modal, Input, Select, Upload, Tag, message, Space, Popconfirm, Switch } from 'antd';
import { InboxOutlined, PlusOutlined, DeleteOutlined, PlayCircleOutlined } from '@ant-design/icons';
import type { UploadFile } from 'antd/es/upload';

interface OneShot {
  id: number; name: string; instrument_type: string; role: string;
  file_path: string; key_root: string; key_root_midi: number;
  is_default: number; description: string;
}
interface InstType { id: number; name: string; category: string; }

const ROLES = [
  { label: '—— 鼓组角色 ——', options: [
    { label: 'Kick（底鼓）', value: 'kick' }, { label: 'Snare（军鼓）', value: 'snare' },
    { label: 'Clap（拍手）', value: 'clap' }, { label: 'Hi-hat（踩镲）', value: 'hihat' },
    { label: 'Open Hi-hat（开镲）', value: 'oh' }, { label: 'Crash/Ride（吊镲）', value: 'crash' },
    { label: 'Percussion（打击乐）', value: 'percussion' }, { label: 'Cowbell（牛铃）', value: 'cowbell' },
    { label: 'Tom（嗵鼓）', value: 'tom' },
  ]},
  { label: '—— 旋律角色 ——', options: [
    { label: 'Chords（和弦）', value: 'chords' }, { label: 'Melody（主旋律）', value: 'melody' },
    { label: 'Counter Melody（副旋律）', value: 'counterMelody' },
    { label: 'Bass（贝斯）', value: 'bass' }, { label: 'Pad（铺底）', value: 'pad' },
    { label: 'FX（音效）', value: 'fx' },
  ]},
];

function getAdminKey() { return localStorage.getItem('admin-key') || ''; }

let _previewCtx: AudioContext | null = null;
async function previewSample(filePath: string) {
  if (!_previewCtx) _previewCtx = new AudioContext();
  const ctx = _previewCtx;
  const resp = await fetch(filePath);
  const buf = await ctx.decodeAudioData(await resp.arrayBuffer());
  const src = ctx.createBufferSource();
  const gain = ctx.createGain();
  gain.gain.value = 0.25;
  src.buffer = buf;
  src.connect(gain);
  gain.connect(ctx.destination);
  src.start();
}

async function api<T>(url: string, options?: RequestInit): Promise<T> {
  const resp = await fetch(`/api/admin${url}`, {
    headers: { ...options?.headers, 'x-admin-key': getAdminKey() },
    ...options,
  });
  if (!resp.ok) throw new Error(await resp.text());
  return resp.json();
}

export default function OneShotManager() {
  const [shots, setShots] = useState<OneShot[]>([]);
  const [instTypes, setInstTypes] = useState<InstType[]>([]);
  const [loading, setLoading] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const [form, setForm] = useState({ name: '', typeId: 0, role: 'kick', key_root: 'C', key_root_midi: 60, is_default: false, description: '' });
  const [fileList, setFileList] = useState<UploadFile[]>([]);

  const load = async () => {
    setLoading(true);
    try {
      const [s, t] = await Promise.all([
        api<{ oneShots: OneShot[] }>('/one-shots'),
        fetch('/api/instrument-types').then(r => r.json()),
      ]);
      setShots(s.oneShots);
      setInstTypes(t.types || []);
    } catch { message.error('加载失败'); }
    setLoading(false);
  };
  useEffect(() => { load(); }, []);

  const handleAdd = async () => {
    if (fileList.length === 0 || !form.name || !form.typeId) { message.warning('请填写名称、选择类型并上传文件'); return; }
    const fd = new FormData();
    fd.append('file', fileList[0].originFileObj as File);
    fd.append('name', form.name);
    const selType = instTypes.find(t => t.id === form.typeId);
    fd.append('instrument_type', selType?.name || '');
    fd.append('role', form.role);
    fd.append('key_root', form.key_root);
    fd.append('key_root_midi', String(form.key_root_midi));
    fd.append('is_default', String(form.is_default));
    fd.append('description', form.description);

    try {
      await fetch('/api/admin/one-shots', { method: 'POST', headers: { 'x-admin-key': getAdminKey() }, body: fd });
      message.success('上传成功');
      setAddOpen(false);
      setFileList([]);
      setForm({ name: '', typeId: 0, role: 'kick', key_root: 'C', key_root_midi: 60, is_default: false, description: '' });
      load();
    } catch { message.error('上传失败'); }
  };

  const handleDelete = async (id: number) => {
    try { await api(`/one-shots/${id}`, { method: 'DELETE' }); message.success('已删除'); load(); }
    catch { message.error('删除失败'); }
  };

  const handleSetDefault = async (id: number) => {
    try { await api(`/one-shots/${id}/set-default`, { method: 'PUT' }); message.success('已设为默认'); load(); }
    catch { message.error('设置失败'); }
  };

  const columns = [
    { title: '名称', dataIndex: 'name', key: 'name', width: 120 },
    { title: '乐器', dataIndex: 'instrument_type', key: 'type', width: 110, render: (v: string) => <Tag color="blue">{v}</Tag> },
    { title: '角色', dataIndex: 'role', key: 'role', width: 100, render: (v: string) => <Tag color="green">{v}</Tag> },
    { title: '根音', key: 'key', width: 80, render: (_: unknown, r: OneShot) => `${r.key_root} (${r.key_root_midi})` },
    {
      title: '默认', dataIndex: 'is_default', key: 'def', width: 70,
      render: (v: number) => v ? <Tag color="green">默认</Tag> : null,
    },
    { title: '路径', dataIndex: 'file_path', key: 'path', ellipsis: true, width: 180 },
    {
      title: '操作', key: 'actions', width: 210,
      render: (_: unknown, r: OneShot) => (
        <Space size="small">
          {!r.is_default && <Button size="small" onClick={() => handleSetDefault(r.id)}>设为默认</Button>}
          <Button size="small" icon={<PlayCircleOutlined />} onClick={() => previewSample(r.file_path)} />
          <Popconfirm title="删除？" onConfirm={() => handleDelete(r.id)} okText="删除" cancelText="取消">
            <Button size="small" danger icon={<DeleteOutlined />} />
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16 }}>
        <span style={{ color: '#999' }}>共 {shots.length} 个 One-Shot</span>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => setAddOpen(true)}>上传 One-Shot</Button>
      </div>
      <Table dataSource={shots} columns={columns} rowKey="id" loading={loading} pagination={false} size="small" />

      <Modal title="上传 One-Shot" open={addOpen} onCancel={() => setAddOpen(false)} onOk={handleAdd} okText="上传" cancelText="取消" width={480}>
        <Space direction="vertical" style={{ width: '100%' }} size="middle">
          <div>
            <div style={{ color: '#999', fontSize: 12, marginBottom: 4 }}>名称</div>
            <Input value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))} placeholder="Kick 808" />
          </div>
          <div>
            <div style={{ color: '#999', fontSize: 12, marginBottom: 4 }}>乐器名称</div>
            <Select
              showSearch
              value={form.typeId || undefined}
              onChange={v => setForm(p => ({ ...p, typeId: v }))}
              style={{ width: '100%' }}
              placeholder="选择乐器"
              options={[
                { label: '鼓组', options: instTypes.filter(t => t.category === 'drums').map(t => ({ label: t.name, value: t.id })) },
                { label: '旋律乐器', options: instTypes.filter(t => t.category === 'melodic').map(t => ({ label: t.name, value: t.id })) },
              ]}
            />
          </div>
          <div>
            <div style={{ color: '#999', fontSize: 12, marginBottom: 4 }}>角色（对应 AI 的 track type）</div>
            <Select
              value={form.role}
              onChange={v => setForm(p => ({ ...p, role: v }))}
              style={{ width: '100%' }}
              options={ROLES}
            />
          </div>
          <div>
            <div style={{ color: '#999', fontSize: 12, marginBottom: 4 }}>WAV 文件</div>
            <Upload.Dragger
              fileList={fileList}
              beforeUpload={file => { setFileList([{ uid: '-1', name: file.name, status: 'done', originFileObj: file }]); return false; }}
              onRemove={() => setFileList([])}
              maxCount={1}
              accept=".wav,.mp3"
            >
              <p className="ant-upload-drag-icon"><InboxOutlined /></p>
              <p className="ant-upload-text">点击或拖拽文件到此处</p>
              <p className="ant-upload-hint">支持 .wav / .mp3 格式</p>
            </Upload.Dragger>
          </div>
          <div style={{ display: 'flex', gap: 12 }}>
            <div style={{ flex: 1 }}>
              <div style={{ color: '#999', fontSize: 12, marginBottom: 4 }}>根音</div>
              <Input value={form.key_root} onChange={e => setForm(p => ({ ...p, key_root: e.target.value }))} placeholder="C" />
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ color: '#999', fontSize: 12, marginBottom: 4 }}>根音 MIDI</div>
              <Input type="number" value={form.key_root_midi} onChange={e => setForm(p => ({ ...p, key_root_midi: parseInt(e.target.value) || 60 }))} />
            </div>
          </div>
          <div>
            <div style={{ color: '#999', fontSize: 12, marginBottom: 4 }}>描述</div>
            <Input.TextArea value={form.description} onChange={e => setForm(p => ({ ...p, description: e.target.value }))} rows={2} />
          </div>
          <div>
            <Switch checked={form.is_default} onChange={v => setForm(p => ({ ...p, is_default: v }))} />
            <span style={{ marginLeft: 8, color: '#999' }}>设为默认</span>
          </div>
        </Space>
      </Modal>
    </div>
  );
}
