import { useEffect } from 'react';
import { Select, Spin } from 'antd';
import { Icon } from '@iconify/react';
import { observer } from 'mobx-react-lite';
import { useNavigate } from 'react-router-dom';
import { aiStore } from '../../stores';
import type { ModelOption } from '../../stores/ai.store';
import './ModelSelector.scss';

function providerIcon(provider: string) {
  if (provider === 'openai') return 'simple-icons:openai';
  if (provider === 'claude') return 'simple-icons:anthropic';
  return 'mdi:api';
}

const LOCAL_AGENT_LOGOS: Record<NonNullable<ModelOption['local_agent']>, { src: string; alt: string }> = {
  codex: { src: 'codex.svg', alt: 'OpenAI Codex' },
  claude: { src: 'claude.svg', alt: 'Claude Code' },
  opencode: { src: 'opencode.svg', alt: 'OpenCode' },
  qwen: { src: 'qwen.svg', alt: 'Qwen Code' },
  kilo: { src: 'kilo.svg', alt: 'Kilo Code' },
  zai: { src: 'zai.svg', alt: 'Z Code' },
};

function localAgentLogo(agent?: ModelOption['local_agent']) {
  if (!agent) return null;
  const logo = LOCAL_AGENT_LOGOS[agent];
  return (
    <img
      className="model-selector__agent-logo-image"
      src={`${import.meta.env.BASE_URL}agent-icons/${logo.src}`}
      alt={logo.alt}
      draggable={false}
    />
  );
}

function modelLabel(model: ModelOption) {
  if (model.local_agent) {
    return (
      <span className="model-selector__option model-selector__option--agent">
        <span className={`model-selector__agent-logo model-selector__agent-logo--${model.local_agent}`}>
          {localAgentLogo(model.local_agent)}
        </span>
        <span className="model-selector__option-copy">
          <strong>{model.name}</strong>
          <small>本机可用 · 已检测{model.version ? ` · ${model.version}` : ''}</small>
        </span>
        <Icon className="model-selector__available" icon="mdi:circle" />
      </span>
    );
  }

  return (
    <span className="model-selector__option model-selector__option--api">
      <span className="model-selector__api-logo"><Icon icon={providerIcon(model.provider)} /></span>
      <span className="model-selector__option-copy">
        <strong>{model.name}</strong>
        <small>{model.model_id}</small>
      </span>
      {model.is_default && <span className="model-selector__default">默认</span>}
    </span>
  );
}

const ModelSelector = observer(function ModelSelector() {
  const navigate = useNavigate();

  useEffect(() => {
    if (!aiStore.modelsLoaded) aiStore.loadModels();
  }, []);

  const localModels = aiStore.models.filter(model => model.local_agent);
  const apiModels = aiStore.models.filter(model => !model.local_agent);
  const options = [
    ...(localModels.length ? [{
      label: '本机 Agent',
      options: localModels.map(model => ({ value: model.id, label: modelLabel(model) })),
    }] : []),
    ...(apiModels.length ? [{
      label: 'API 模型',
      options: apiModels.map(model => ({ value: model.id, label: modelLabel(model) })),
    }] : []),
  ];

  if (!aiStore.modelsLoaded) {
    return <div className="model-selector"><div className="model-selector__label">AI 模型</div><Spin size="small" /></div>;
  }

  if (aiStore.models.length === 0) {
    return (
      <div className="model-selector">
        <div className="model-selector__label">AI 模型</div>
        <button type="button" className="model-selector__empty" onClick={() => navigate('/model-settings')}>未检测到本机 Agent，点击配置 API 连接</button>
      </div>
    );
  }

  return (
    <div className="model-selector">
      <div className="model-selector__label">AI 模型</div>
      <Select
        value={aiStore.selectedModelId}
        onChange={value => aiStore.setSelectedModel(value)}
        options={options}
        optionLabelProp="label"
        placeholder="选择 AI 模型"
        className="model-selector__select"
        classNames={{ popup: { root: 'model-selector__dropdown' } }}
        popupRender={menu => (
          <>
            {menu}
            <button
              type="button"
              className="model-selector__manage"
              onMouseDown={event => event.preventDefault()}
              onClick={() => navigate('/model-settings')}
            >
              <Icon icon="mdi:cog-outline" />
              管理 API 连接
            </button>
          </>
        )}
        style={{ width: '100%' }}
      />
    </div>
  );
});

export default ModelSelector;
