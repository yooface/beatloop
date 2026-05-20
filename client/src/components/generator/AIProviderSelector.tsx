import type { AIProvider } from '../../types/composition';
import { Select, Input } from 'antd';
import './AIProviderSelector.scss';

interface Props {
  provider: AIProvider;
  onChange: (p: AIProvider) => void;
  model: string;
  onModelChange: (m: string) => void;
  endpoint: string;
  onEndpointChange: (e: string) => void;
}

const PROVIDERS: { id: AIProvider; label: string; defaultModel: string }[] = [
  { id: 'claude', label: 'Claude (Anthropic)', defaultModel: 'claude-sonnet-4-20250514' },
  { id: 'openai', label: 'OpenAI (GPT)', defaultModel: 'gpt-4o' },
  { id: 'compatible', label: '兼容接口 (DeepSeek / 通义 / Ollama)', defaultModel: '' },
];

export default function AIProviderSelector({ provider, onChange, model, onModelChange, endpoint, onEndpointChange }: Props) {
  return (
    <div className="ai-provider-selector">
      <label className="ai-provider-selector__label">AI 模型</label>
      <Select
        value={provider}
        onChange={(p) => {
          onChange(p);
          const def = PROVIDERS.find(x => x.id === p);
          if (def) onModelChange(def.defaultModel);
        }}
        options={PROVIDERS.map(p => ({ label: p.label, value: p.id }))}
        className="ai-provider-selector__select"
      />
      {provider === 'compatible' && (
        <div className="ai-provider-selector__extra">
          <Input
            value={model}
            onChange={e => onModelChange(e.target.value)}
            placeholder="模型名称 (如 deepseek-chat)"
          />
          <Input
            value={endpoint}
            onChange={e => onEndpointChange(e.target.value)}
            placeholder="API Endpoint URL"
          />
        </div>
      )}
    </div>
  );
}
