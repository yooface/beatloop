import React, { useEffect, useState } from 'react';
import { Table, Button, Modal, Input, Select, Upload, Tag, message, Space, Popconfirm, Switch, Tabs } from 'antd';
import { InboxOutlined, PlusOutlined, DeleteOutlined, PlayCircleOutlined, EditOutlined } from '@ant-design/icons';
import type { UploadFile } from 'antd/es/upload';
import { authStore } from '../stores';

interface OneShot {
  id: number; name: string; instrument_type: string; role: string;
  file_path: string; key_root: string; key_root_midi: number;
  is_default: number; description: string;
}
interface InstType { id: number; name: string; category: string; }

const ROLE_TABS = [
  { key: 'all', label: '全部' },
  { key: 'kick', label: 'Kick' },
  { key: 'snare', label: 'Snare' },
  { key: 'hihat', label: 'Hi-hat' },
  { key: 'clap', label: 'Clap' },
  { key: 'percussion', label: 'Percussion' },
  { key: 'bass', label: 'Bass' },
  { key: 'chords', label: 'Chords' },
  { key: 'melody', label: 'Melody' },
  { key: 'pad', label: 'Pad' },
  { key: 'fx', label: 'FX' },
];

const ROLE_COLORS: Record<string, string> = {
  kick: '#1677ff', snare: '#f5222d', clap: '#fa8c16', hihat: '#13c2c2', oh: '#13c2c2',
  crash: '#eb2f96', percussion: '#722ed1', cowbell: '#faad14', tom: '#2f54eb',
  chords: '#1DB954', melody: '#1DB954', counterMelody: '#1DB954',
  bass: '#1DB954', pad: '#1DB954', fx: '#1DB954',
};

const ROLE_OPTIONS = [
  { label: '鼓组', options: [
    { label: 'Kick', value: 'kick' }, { label: 'Snare', value: 'snare' },
    { label: 'Clap', value: 'clap' }, { label: 'Hi-hat', value: 'hihat' },
    { label: 'Open Hi-hat', value: 'oh' }, { label: 'Crash/Ride', value: 'crash' },
    { label: 'Percussion', value: 'percussion' }, { label: 'Cowbell', value: 'cowbell' },
    { label: 'Tom', value: 'tom' },
  ]},
  { label: '旋律 & 贝斯', options: [
    { label: 'Chords', value: 'chords' }, { label: 'Melody', value: 'melody' },
    { label: 'Counter Melody', value: 'counterMelody' },
    { label: 'Bass', value: 'bass' }, { label: 'Pad', value: 'pad' },
    { label: 'FX', value: 'fx' },
  ]},
];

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
    headers: { ...options?.headers, 'x-admin-key': authStore.getKey() },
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
  const [editTarget, setEditTarget] = useState<OneShot | null>(null);
  const [filter, setFilter] = useState('all');
  const [form, setForm] = useState({ name: '', typeId: 0, role: 'kick', instrumentType: '', key_root: 'C', key_root_midi: 60, is_default: false, description: '' });
  const [fileList, setFileList] = useState<UploadFile[]>([]);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [total, setTotal] = useState(0);
  const [roleCounts, setRoleCounts] = useState<Record<string, number>>({});

  const load = async (p?: number, ps?: number, role?: string) => {
    setLoading(true);
    try {
      const pg = p ?? page;
      const pz = ps ?? pageSize;
      const r = role !== undefined ? role : filter;
      const params = new URLSearchParams({ page: String(pg), pageSize: String(pz) });
      if (r !== 'all') params.set('role', r);

      const [s, t] = await Promise.all([
        api<{ oneShots: OneShot[]; total: number; roleCounts: { role: string; count: number }[] }>(`/one-shots?${params.toString()}`),
        fetch('/api/instrument-types').then(r => r.json()),
      ]);
      setShots(s.oneShots);
      setTotal(s.total);
      setRoleCounts(Object.fromEntries(s.roleCounts.map(rc => [rc.role, rc.count])));
      setInstTypes(t.types || []);
    } catch { message.error('加载失败'); }
    setLoading(false);
  };
  useEffect(() => { load(); }, []);

  const handleFilterChange = (key: string) => {
    setFilter(key);
    setPage(1);
    load(1, pageSize, key);
  };

  const handleTableChange = (pagination: { current?: number; pageSize?: number }) => {
    const p = pagination.current || 1;
    const ps = pagination.pageSize || 20;
    setPage(p);
    setPageSize(ps);
    load(p, ps);
  };

  const openAdd = (presetRole?: string) => {
    const role = presetRole || 'kick';
    setForm({ name: '', typeId: 0, role, instrumentType: '', key_root: 'C', key_root_midi: 60, is_default: false, description: '' });
    setFileList([]);
    setAddOpen(true);
  };

  const openEdit = (shot: OneShot) => {
    setEditTarget(shot);
    setForm({
      name: shot.name,
      typeId: 0,
      role: shot.role,
      instrumentType: shot.instrument_type,
      key_root: shot.key_root,
      key_root_midi: shot.key_root_midi,
      is_default: !!shot.is_default,
      description: shot.description || '',
    });
    setFileList([]);
  };

  const handleAdd = async () => {
    if (fileList.length === 0 || !form.name || !form.role) { message.warning('请填写名称、角色并上传文件'); return; }
    const fd = new FormData();
    fd.append('file', fileList[0].originFileObj as File);
    fd.append('name', form.name);
    fd.append('role', form.role);
    fd.append('key_root', form.key_root);
    fd.append('key_root_midi', String(form.key_root_midi));
    fd.append('is_default', String(form.is_default));
    fd.append('description', form.description);
    // instrument_type from the file's matched type or role
    const selType = instTypes.find(t => t.id === form.typeId);
    fd.append('instrument_type', selType?.name || form.role);

    try {
      await fetch('/api/admin/one-shots', { method: 'POST', headers: { 'x-admin-key': authStore.getKey() }, body: fd });
      message.success('上传成功');
      setAddOpen(false);
      load();
    } catch { message.error('上传失败'); }
  };

  const handleEdit = async () => {
    if (!editTarget) return;
    try {
      await fetch(`/api/admin/one-shots/${editTarget.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', 'x-admin-key': authStore.getKey() },
        body: JSON.stringify({
          name: form.name,
          role: form.role,
          instrument_type: form.instrumentType,
          key_root: form.key_root,
          key_root_midi: form.key_root_midi,
          is_default: String(form.is_default),
          description: form.description,
        }),
      });
      message.success('已更新');
      setEditTarget(null);
      load();
    } catch { message.error('更新失败'); }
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
    { title: '名称', dataIndex: 'name', key: 'name', width: 140, render: (v: string, r: OneShot) => (
      <Space size={4}>
        {r.is_default ? <Tag color="gold" style={{ margin: 0, fontSize: 10, lineHeight: '18px' }}>默认</Tag> : null}
        <span>{v}</span>
      </Space>
    )},
    { title: '角色', dataIndex: 'role', key: 'role', width: 90,
      render: (v: string) => <Tag color={ROLE_COLORS[v] || '#888'}>{v}</Tag> },
    { title: '乐器', dataIndex: 'instrument_type', key: 'type', width: 120, render: (v: string) => <Tag color="blue">{v}</Tag> },
    { title: '根音', key: 'key', width: 80, render: (_: unknown, r: OneShot) => `${r.key_root} (${r.key_root_midi})` },
    {
      title: '操作', key: 'actions', width: 200,
      render: (_: unknown, r: OneShot) => (
        <Space size="small">
          <Button size="small" icon={<PlayCircleOutlined />} onClick={() => previewSample(r.file_path)} />
          <Button size="small" icon={<EditOutlined />} onClick={() => openEdit(r)} />
          <Popconfirm title="删除？" onConfirm={() => handleDelete(r.id)} okText="删除" cancelText="取消">
            <Button size="small" danger icon={<DeleteOutlined />} />
          </Popconfirm>
          {!r.is_default && <Button size="small" onClick={() => handleSetDefault(r.id)}>设为默认</Button>}
        </Space>
      ),
    },
  ];

  const allCount = Object.values(roleCounts).reduce((a, b) => a + b, 0);
  const tabItems = ROLE_TABS.map(t => {
    const count = t.key === 'all' ? allCount : (roleCounts[t.key] || 0);
    return { key: t.key, label: `${t.label} (${count})` };
  });

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <Tabs activeKey={filter} onChange={handleFilterChange} items={tabItems} style={{ marginBottom: 0, flex: 1 }} />
        <Button type="primary" icon={<PlusOutlined />} onClick={() => openAdd(filter !== 'all' ? filter : undefined)}>上传 One-Shot</Button>
      </div>
      <Table
        dataSource={shots}
        columns={columns}
        rowKey="id"
        loading={loading}
        size="small"
        onChange={handleTableChange}
        pagination={{
          current: page,
          pageSize: pageSize,
          total: total,
          showSizeChanger: true,
          pageSizeOptions: ['10', '20', '50', '100'],
          showTotal: (t: number) => `共 ${t} 条`,
        }}
      />

      {/* Upload Modal */}
      <Modal title="上传 One-Shot" open={addOpen} onCancel={() => setAddOpen(false)} onOk={handleAdd} okText="上传" cancelText="取消" width={480}>
        <Space direction="vertical" style={{ width: '100%' }} size="middle">
          <div>
            <div style={{ color: '#999', fontSize: 12, marginBottom: 4 }}>WAV 文件</div>
            <Upload.Dragger
              fileList={fileList}
              beforeUpload={file => {
                setFileList([{ uid: '-1', name: file.name, status: 'done', originFileObj: file }]);
                // Auto-fill name from filename if empty
                setForm(p => {
                  if (p.name) return p;
                  const dotIdx = file.name.lastIndexOf('.');
                  const baseName = dotIdx > 0 ? file.name.slice(0, dotIdx) : file.name;
                  return { ...p, name: baseName };
                });
                return false;
              }}
              onRemove={() => setFileList([])}
              maxCount={1}
              accept=".wav,.mp3"
            >
              <p className="ant-upload-drag-icon"><InboxOutlined /></p>
              <p className="ant-upload-text">点击或拖拽文件到此处</p>
              <p className="ant-upload-hint">支持 .wav / .mp3 格式</p>
            </Upload.Dragger>
          </div>
          <div>
            <div style={{ color: '#999', fontSize: 12, marginBottom: 4 }}>名称</div>
            <Input value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))} placeholder="如 Kick 808" />
          </div>
          <div>
            <div style={{ color: '#999', fontSize: 12, marginBottom: 4 }}>乐器名称</div>
            <Select
              showSearch
              value={form.typeId || undefined}
              onChange={v => setForm(p => ({ ...p, typeId: v }))}
              style={{ width: '100%' }}
              placeholder="搜索选择乐器类型"
              optionFilterProp="label"
              options={[
                { label: '鼓组', options: instTypes.filter(t => t.category === 'drums').map(t => ({ label: t.name, value: t.id })) },
                { label: '旋律乐器', options: instTypes.filter(t => t.category === 'melodic').map(t => ({ label: t.name, value: t.id })) },
              ]}
            />
          </div>
          <div>
            <div style={{ color: '#999', fontSize: 12, marginBottom: 4 }}>角色</div>
            <Select showSearch value={form.role} onChange={v => setForm(p => ({ ...p, role: v }))} style={{ width: '100%' }} options={ROLE_OPTIONS} optionFilterProp="label" />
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
            <span style={{ marginLeft: 8, color: '#999' }}>设为默认音色</span>
          </div>
        </Space>
      </Modal>

      {/* Edit Modal */}
      <Modal title={`编辑: ${editTarget?.name || ''}`} open={!!editTarget} onCancel={() => setEditTarget(null)} onOk={handleEdit} okText="保存" cancelText="取消" width={480}>
        <Space direction="vertical" style={{ width: '100%' }} size="middle">
          <div>
            <div style={{ color: '#999', fontSize: 12, marginBottom: 4 }}>名称</div>
            <Input value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))} />
          </div>
          <div>
            <div style={{ color: '#999', fontSize: 12, marginBottom: 4 }}>乐器名称</div>
            <Select
              showSearch
              value={form.instrumentType || undefined}
              onChange={v => setForm(p => ({ ...p, instrumentType: v }))}
              style={{ width: '100%' }}
              placeholder="搜索选择乐器类型"
              options={instTypes.map(t => ({ label: t.name, value: t.name }))}
              optionFilterProp="label"
            />
          </div>
          <div>
            <div style={{ color: '#999', fontSize: 12, marginBottom: 4 }}>角色</div>
            <Select showSearch value={form.role} onChange={v => setForm(p => ({ ...p, role: v }))} style={{ width: '100%' }} options={ROLE_OPTIONS} optionFilterProp="label" />
          </div>
          <div style={{ display: 'flex', gap: 12 }}>
            <div style={{ flex: 1 }}>
              <div style={{ color: '#999', fontSize: 12, marginBottom: 4 }}>根音</div>
              <Input value={form.key_root} onChange={e => setForm(p => ({ ...p, key_root: e.target.value }))} />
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
            <span style={{ marginLeft: 8, color: '#999' }}>设为默认音色</span>
          </div>
        </Space>
      </Modal>
    </div>
  );
}
