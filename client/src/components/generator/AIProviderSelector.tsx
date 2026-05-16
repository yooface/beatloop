import type { AIProvider } from 'shared';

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
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      <label style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>AI 模型</label>
      <select
        value={provider}
        onChange={e => {
          const p = e.target.value as AIProvider;
          onChange(p);
          const def = PROVIDERS.find(x => x.id === p);
          if (def) onModelChange(def.defaultModel);
        }}
        style={{
          padding: '8px 12px',
          background: 'var(--bg-primary)',
          border: '1px solid var(--border)',
          borderRadius: 'var(--radius-md)',
          color: 'var(--text-primary)',
          fontSize: '13px',
        }}
      >
        {PROVIDERS.map(p => (
          <option key={p.id} value={p.id}>{p.label}</option>
        ))}
      </select>
      {provider === 'compatible' && (
        <>
          <input
            type="text"
            value={model}
            onChange={e => onModelChange(e.target.value)}
            placeholder="模型名称 (如 deepseek-chat)"
            style={{
              padding: '8px 12px',
              background: 'var(--bg-primary)',
              border: '1px solid var(--border)',
              borderRadius: 'var(--radius-md)',
              color: 'var(--text-primary)',
              fontSize: '13px',
            }}
          />
          <input
            type="text"
            value={endpoint}
            onChange={e => onEndpointChange(e.target.value)}
            placeholder="API Endpoint URL"
            style={{
              padding: '8px 12px',
              background: 'var(--bg-primary)',
              border: '1px solid var(--border)',
              borderRadius: 'var(--radius-md)',
              color: 'var(--text-primary)',
              fontSize: '13px',
            }}
          />
        </>
      )}
    </div>
  );
}
