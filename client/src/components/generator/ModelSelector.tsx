import { useEffect } from 'react';
import { Select, Spin } from 'antd';
import { SettingOutlined } from '@ant-design/icons';
import { observer } from 'mobx-react-lite';
import { useNavigate } from 'react-router-dom';
import { aiStore } from '../../stores';
import './ModelSelector.scss';

const ModelSelector = observer(function ModelSelector() {
  const navigate = useNavigate();

  useEffect(() => {
    if (!aiStore.modelsLoaded) aiStore.loadModels();
  }, []);

  const systemModels = aiStore.systemModels;
  const userModels = aiStore.userModels;
  const hasModels = aiStore.models.length > 0;

  const options = [];

  if (systemModels.length > 0) {
    options.push({
      label: '系统模型',
      options: systemModels.map(m => ({
        value: m.id,
        label: `${m.is_default ? '● ' : ''}${m.name}`,
        model: m,
      })),
    });
  }

  if (userModels.length > 0) {
    options.push({
      label: '我的模型',
      options: userModels.map(m => ({
        value: m.id,
        label: `◇ ${m.name}`,
        model: m,
      })),
    });
  }

  if (options.length > 0) {
    options.push({
      label: '',
      options: [{
        value: '__manage__' as any,
        label: '管理自定义模型...',
      }],
    });
  }

  const handleChange = (value: number | string) => {
    if (value === '__manage__') {
      navigate('/settings');
      return;
    }
    aiStore.setSelectedModel(value as number);
  };

  if (!aiStore.modelsLoaded) {
    return (
      <div className="model-selector">
        <div className="model-selector__label">AI 模型</div>
        <Spin size="small" />
      </div>
    );
  }

  if (!hasModels) {
    return (
      <div className="model-selector">
        <div className="model-selector__label">AI 模型</div>
        <div className="model-selector__empty">暂无可用模型，请联系管理员配置</div>
      </div>
    );
  }

  return (
    <div className="model-selector">
      <div className="model-selector__label">AI 模型</div>
      <Select
        value={aiStore.selectedModelId}
        onChange={handleChange}
        options={options}
        placeholder="选择 AI 模型"
        classNames={{ popup: { root: 'model-selector__dropdown' } }}
        style={{ width: '100%' }}
      />
    </div>
  );
});

export default ModelSelector;
