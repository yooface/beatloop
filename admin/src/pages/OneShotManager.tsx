import React, { useEffect, useMemo, useState } from 'react';
import { Table, Button, Modal, Input, Select, Upload, Tag, message, Space, Popconfirm, Switch, Tabs } from 'antd';
import { InboxOutlined, PlusOutlined, DeleteOutlined, PlayCircleOutlined, EditOutlined } from '@ant-design/icons';
import type { UploadFile } from 'antd/es/upload';
import { authStore } from '../stores';
import './OneShotManager.scss';

interface OneShot {
  id: number;
  name: string;
  instrument_type: string;
  role: string;
  file_path: string;
  key_root: string;
  key_root_midi: number;
  is_default: number;
  description: string;
}

interface InstType {
  id: number;
  name: string;
  category: string;
}

const ROLE_GROUPS = [
  {
    key: 'all',
    label: '全部',
    roles: [],
  },
  {
    key: 'drums',
    label: '鼓组',
    roles: ['kick', 'snare', 'clap', 'hihat', 'oh', 'crash', 'percussion', 'cowbell', 'tom', 'drumKit'],
  },
  {
    key: 'low-end',
    label: '低频',
    roles: ['808', '808 Sub', 'sub', 'bass', 'lowEnd'],
  },
  {
    key: 'keys',
    label: '键盘/和声',
    roles: ['piano', 'Piano', 'rhodes', 'Rhodes', 'keys', 'chords'],
  },
  {
    key: 'guitar',
    label: '吉他',
    roles: ['guitar', 'Guitar'],
  },
  {
    key: 'melodic',
    label: '旋律乐器',
    roles: ['lead', 'melody', 'counterMelody', 'flute', 'Flute', 'bell', 'Bell', 'brass', 'Brass', 'strings', 'Strings'],
  },
  {
    key: 'texture',
    label: '氛围/质感',
    roles: ['pad', 'Pad', 'texture', 'ambience'],
  },
  {
    key: 'fx',
    label: 'FX/转场',
    roles: ['fx', 'FX', 'riser', 'transition', 'oneShot'],
  },
];

const ROLE_OPTIONS = [
  {
    label: '鼓组',
    options: [
      { label: 'Kick', value: 'kick' },
      { label: 'Snare', value: 'snare' },
      { label: 'Clap', value: 'clap' },
      { label: 'Hi-hat', value: 'hihat' },
      { label: 'Open Hi-hat', value: 'oh' },
      { label: 'Crash / Ride', value: 'crash' },
      { label: 'Percussion', value: 'percussion' },
      { label: 'Cowbell', value: 'cowbell' },
      { label: 'Tom', value: 'tom' },
      { label: 'Drum Kit', value: 'drumKit' },
    ],
  },
  {
    label: '低频',
    options: [
      { label: '808 Sub', value: '808 Sub' },
      { label: 'Sub Bass', value: 'sub' },
      { label: 'Bass', value: 'bass' },
      { label: 'Low End', value: 'lowEnd' },
    ],
  },
  {
    label: '乐器/用途',
    options: [
      { label: 'Piano', value: 'Piano' },
      { label: 'Rhodes', value: 'Rhodes' },
      { label: 'Keys', value: 'keys' },
      { label: 'Guitar', value: 'Guitar' },
      { label: 'Flute', value: 'Flute' },
      { label: 'Bell / Pluck', value: 'Bell' },
      { label: 'Brass / Horn', value: 'Brass' },
      { label: 'Strings', value: 'Strings' },
      { label: 'Lead', value: 'lead' },
      { label: 'Texture', value: 'texture' },
      { label: 'Pad / Atmosphere', value: 'Pad' },
      { label: 'FX', value: 'FX' },
      { label: 'Riser / Transition', value: 'riser' },
      { label: 'One Shot Accent', value: 'oneShot' },
    ],
  },
];

const ROLE_COLORS: Record<string, string> = {
  kick: '#1677ff',
  snare: '#f5222d',
  clap: '#fa8c16',
  hihat: '#13c2c2',
  oh: '#13c2c2',
  crash: '#eb2f96',
  percussion: '#722ed1',
  cowbell: '#faad14',
  tom: '#2f54eb',
  drumKit: '#0958d9',
  bass: '#1d39c4',
  sub: '#1d39c4',
  lowEnd: '#1d39c4',
  '808 Sub': '#1d39c4',
  Piano: '#1DB954',
  Rhodes: '#1DB954',
  keys: '#1DB954',
  Guitar: '#52c41a',
  Flute: '#08979c',
  Bell: '#d4b106',
  Brass: '#d48806',
  Strings: '#531dab',
  lead: '#eb2f96',
  texture: '#8c8c8c',
  Pad: '#8c8c8c',
  FX: '#595959',
  fx: '#595959',
  riser: '#595959',
  oneShot: '#595959',
};

const DEFAULT_FORM = {
  name: '',
  typeId: 0,
  role: 'kick',
  instrumentType: '',
  key_root: 'C',
  key_root_midi: 60,
  is_default: false,
  description: '',
};

let previewCtx: AudioContext | null = null;

async function previewSample(filePath: string) {
  if (!previewCtx) previewCtx = new AudioContext();
  const resp = await fetch(filePath);
  const buf = await previewCtx.decodeAudioData(await resp.arrayBuffer());
  const src = previewCtx.createBufferSource();
  const gain = previewCtx.createGain();
  gain.gain.value = 0.25;
  src.buffer = buf;
  src.connect(gain);
  gain.connect(previewCtx.destination);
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

function roleMatchesGroup(shot: OneShot, groupKey: string) {
  if (groupKey === 'all') return true;
  const group = ROLE_GROUPS.find(item => item.key === groupKey);
  if (!group) return true;
  const text = `${shot.role} ${shot.instrument_type} ${shot.name}`.toLowerCase();
  return group.roles.some(role => text.includes(role.toLowerCase()));
}

function inferInstrumentType(instTypes: InstType[], typeId: number, role: string, fallback: string) {
  const selected = instTypes.find(t => t.id === typeId);
  return selected?.name || fallback || role;
}

export default function OneShotManager() {
  const [shots, setShots] = useState<OneShot[]>([]);
  const [instTypes, setInstTypes] = useState<InstType[]>([]);
  const [loading, setLoading] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<OneShot | null>(null);
  const [activeGroup, setActiveGroup] = useState('all');
  const [search, setSearch] = useState('');
  const [form, setForm] = useState(DEFAULT_FORM);
  const [fileList, setFileList] = useState<UploadFile[]>([]);

  const load = async () => {
    setLoading(true);
    try {
      const [shotData, typeData] = await Promise.all([
        api<{ oneShots: OneShot[] }>('/one-shots?all=true'),
        fetch('/api/instrument-types').then(r => r.json()),
      ]);
      setShots(shotData.oneShots);
      setInstTypes(typeData.types || []);
    } catch {
      message.error('加载 One-Shot 音色库失败');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const filteredShots = useMemo(() => {
    const q = search.trim().toLowerCase();
    return shots.filter(shot => {
      if (!roleMatchesGroup(shot, activeGroup)) return false;
      if (!q) return true;
      return `${shot.name} ${shot.instrument_type} ${shot.role} ${shot.description || ''}`.toLowerCase().includes(q);
    });
  }, [shots, activeGroup, search]);

  const tabItems = ROLE_GROUPS.map(group => {
    const count = shots.filter(shot => roleMatchesGroup(shot, group.key)).length;
    return { key: group.key, label: `${group.label} (${count})` };
  });

  const openAdd = (presetGroup?: string) => {
    const group = ROLE_GROUPS.find(item => item.key === presetGroup);
    const role = group?.roles[0] || 'kick';
    setForm({ ...DEFAULT_FORM, role });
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
    if (fileList.length === 0 || !form.name || !form.role) {
      message.warning('请填写名称、用途，并上传音频文件');
      return;
    }

    const fd = new FormData();
    fd.append('file', fileList[0].originFileObj as File);
    fd.append('name', form.name);
    fd.append('role', form.role);
    fd.append('key_root', form.key_root);
    fd.append('key_root_midi', String(form.key_root_midi));
    fd.append('is_default', String(form.is_default));
    fd.append('description', form.description);
    fd.append('instrument_type', inferInstrumentType(instTypes, form.typeId, form.role, form.instrumentType));

    try {
      const resp = await fetch('/api/admin/one-shots', {
        method: 'POST',
        headers: { 'x-admin-key': authStore.getKey() },
        body: fd,
      });
      if (!resp.ok) throw new Error(await resp.text());
      message.success('上传成功');
      setAddOpen(false);
      load();
    } catch {
      message.error('上传失败');
    }
  };

  const handleEdit = async () => {
    if (!editTarget) return;
    try {
      const resp = await fetch(`/api/admin/one-shots/${editTarget.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', 'x-admin-key': authStore.getKey() },
        body: JSON.stringify({
          name: form.name,
          role: form.role,
          instrument_type: inferInstrumentType(instTypes, form.typeId, form.role, form.instrumentType),
          key_root: form.key_root,
          key_root_midi: form.key_root_midi,
          is_default: String(form.is_default),
          description: form.description,
        }),
      });
      if (!resp.ok) throw new Error(await resp.text());
      message.success('已更新');
      setEditTarget(null);
      load();
    } catch {
      message.error('更新失败');
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await api(`/one-shots/${id}`, { method: 'DELETE' });
      message.success('已删除');
      load();
    } catch {
      message.error('删除失败');
    }
  };

  const handleSetDefault = async (id: number) => {
    try {
      await api(`/one-shots/${id}/set-default`, { method: 'PUT' });
      message.success('已设为默认音色');
      load();
    } catch {
      message.error('设置默认失败');
    }
  };

  const instrumentOptions = [
    {
      label: '鼓组 / 打击',
      options: instTypes.filter(t => t.category === 'drums').map(t => ({ label: t.name, value: t.id })),
    },
    {
      label: '乐器 / 音源',
      options: instTypes.filter(t => t.category !== 'drums').map(t => ({ label: t.name, value: t.id })),
    },
  ];

  const columns = [
    {
      title: '名称',
      dataIndex: 'name',
      key: 'name',
      width: 220,
      render: (value: string, record: OneShot) => (
        <Space size={6}>
          {record.is_default ? <Tag color="gold" style={{ margin: 0 }}>默认</Tag> : null}
          <span>{value}</span>
        </Space>
      ),
    },
    {
      title: '用途',
      dataIndex: 'role',
      key: 'role',
      width: 130,
      render: (value: string) => <Tag color={ROLE_COLORS[value] || '#888'}>{value}</Tag>,
    },
    {
      title: '乐器 / 音源',
      dataIndex: 'instrument_type',
      key: 'instrument_type',
      width: 160,
      render: (value: string) => <Tag color="blue">{value}</Tag>,
    },
    {
      title: '根音',
      key: 'key',
      width: 110,
      render: (_: unknown, record: OneShot) => `${record.key_root || 'C'} (${record.key_root_midi || 60})`,
    },
    {
      title: '描述',
      dataIndex: 'description',
      key: 'description',
      ellipsis: true,
    },
    {
      title: '操作',
      key: 'actions',
      width: 220,
      render: (_: unknown, record: OneShot) => (
        <Space size="small">
          <Button size="small" icon={<PlayCircleOutlined />} onClick={() => previewSample(record.file_path)} />
          <Button size="small" icon={<EditOutlined />} onClick={() => openEdit(record)} />
          <Popconfirm title="确认删除这个音色？" onConfirm={() => handleDelete(record.id)} okText="删除" cancelText="取消">
            <Button size="small" danger icon={<DeleteOutlined />} />
          </Popconfirm>
          {!record.is_default && <Button size="small" onClick={() => handleSetDefault(record.id)}>设为默认</Button>}
        </Space>
      ),
    },
  ];

  const formContent = (
    <Space direction="vertical" style={{ width: '100%' }} size="middle">
      {!editTarget && (
        <div>
          <div style={{ color: '#999', fontSize: 12, marginBottom: 4 }}>音频文件</div>
          <Upload.Dragger
            fileList={fileList}
            beforeUpload={file => {
              setFileList([{ uid: '-1', name: file.name, status: 'done', originFileObj: file }]);
              setForm(prev => {
                if (prev.name) return prev;
                const dotIdx = file.name.lastIndexOf('.');
                const baseName = dotIdx > 0 ? file.name.slice(0, dotIdx) : file.name;
                return { ...prev, name: baseName };
              });
              return false;
            }}
            onRemove={() => setFileList([])}
            maxCount={1}
            accept=".wav,.mp3"
          >
            <p className="ant-upload-drag-icon"><InboxOutlined /></p>
            <p className="ant-upload-text">点击或拖拽文件到这里</p>
            <p className="ant-upload-hint">支持 .wav / .mp3，建议上传干净的单发音色或短循环切片</p>
          </Upload.Dragger>
        </div>
      )}

      <div>
        <div style={{ color: '#999', fontSize: 12, marginBottom: 4 }}>名称</div>
        <Input value={form.name} onChange={e => setForm(prev => ({ ...prev, name: e.target.value }))} placeholder="例如 Cloudy Rhodes C4" />
      </div>

      <div>
        <div style={{ color: '#999', fontSize: 12, marginBottom: 4 }}>用途</div>
        <Select
          showSearch
          value={form.role}
          onChange={value => setForm(prev => ({ ...prev, role: value }))}
          style={{ width: '100%' }}
          options={ROLE_OPTIONS}
          optionFilterProp="label"
        />
      </div>

      <div>
        <div style={{ color: '#999', fontSize: 12, marginBottom: 4 }}>乐器 / 音源名称</div>
        <Select
          showSearch
          value={form.typeId || undefined}
          onChange={value => setForm(prev => ({ ...prev, typeId: value, instrumentType: '' }))}
          style={{ width: '100%' }}
          placeholder={form.instrumentType || '选择已有乐器类型，或在下方手动填写'}
          optionFilterProp="label"
          options={instrumentOptions}
          allowClear
        />
        <Input
          style={{ marginTop: 8 }}
          value={form.instrumentType}
          onChange={e => setForm(prev => ({ ...prev, instrumentType: e.target.value, typeId: 0 }))}
          placeholder="手动名称，例如 808 Sub、Rhodes、Nylon Guitar、Tape FX"
        />
      </div>

      <div style={{ display: 'flex', gap: 12 }}>
        <div style={{ flex: 1 }}>
          <div style={{ color: '#999', fontSize: 12, marginBottom: 4 }}>根音</div>
          <Input value={form.key_root} onChange={e => setForm(prev => ({ ...prev, key_root: e.target.value }))} placeholder="C" />
        </div>
        <div style={{ flex: 1 }}>
          <div style={{ color: '#999', fontSize: 12, marginBottom: 4 }}>根音 MIDI</div>
          <Input
            type="number"
            value={form.key_root_midi}
            onChange={e => setForm(prev => ({ ...prev, key_root_midi: parseInt(e.target.value, 10) || 60 }))}
          />
        </div>
      </div>

      <div>
        <div style={{ color: '#999', fontSize: 12, marginBottom: 4 }}>描述</div>
        <Input.TextArea
          value={form.description}
          onChange={e => setForm(prev => ({ ...prev, description: e.target.value }))}
          rows={2}
          placeholder="说明音色质感、适合的风格、是否需要移调等"
        />
      </div>

      <div>
        <Switch checked={form.is_default} onChange={value => setForm(prev => ({ ...prev, is_default: value }))} />
        <span style={{ marginLeft: 8, color: '#999' }}>设为该用途的默认音色</span>
      </div>
    </Space>
  );

  return (
    <div className="one-shot-manager">
      <div className="one-shot-manager__toolbar">
        <Tabs activeKey={activeGroup} onChange={setActiveGroup} items={tabItems} style={{ marginBottom: 0, flex: 1 }} />
        <Input.Search
          allowClear
          placeholder="搜索名称、用途、乐器或描述"
          value={search}
          onChange={e => setSearch(e.target.value)}
          style={{ width: 260 }}
        />
        <Button type="primary" icon={<PlusOutlined />} onClick={() => openAdd(activeGroup)}>上传 One-Shot</Button>
      </div>

      <div className="one-shot-manager__table">
      <Table
        dataSource={filteredShots}
        columns={columns}
        rowKey="id"
        loading={loading}
        size="small"
        scroll={{ x: 1000, y: 'calc(100vh - 286px)' }}
        pagination={{
          pageSize: 20,
          showSizeChanger: true,
          pageSizeOptions: ['10', '20', '50', '100'],
          showTotal: total => `共 ${total} 条`,
        }}
      />
      </div>

      <Modal title="上传 One-Shot" open={addOpen} onCancel={() => setAddOpen(false)} onOk={handleAdd} okText="上传" cancelText="取消" width={560}>
        {formContent}
      </Modal>

      <Modal
        title={`编辑：${editTarget?.name || ''}`}
        open={!!editTarget}
        onCancel={() => setEditTarget(null)}
        onOk={handleEdit}
        okText="保存"
        cancelText="取消"
        width={560}
      >
        {formContent}
      </Modal>
    </div>
  );
}
