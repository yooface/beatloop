import React, { useState } from 'react';

interface Props {
  value: string;
  onChange: (val: string) => void;
}

export default function APIKeyInput({ value, onChange }: Props) {
  const [visible, setVisible] = useState(false);

  return (
    <div>
      <label style={{ fontSize: '13px', color: 'var(--text-secondary)', display: 'block', marginBottom: 6 }}>
        AI API Key
      </label>
      <div style={{ display: 'flex', gap: 4 }}>
        <input
          type={visible ? 'text' : 'password'}
          value={value}
          onChange={e => onChange(e.target.value)}
          placeholder="sk-..."
          style={{
            flex: 1,
            padding: '8px 12px',
            background: 'var(--bg-primary)',
            border: '1px solid var(--border)',
            borderRadius: 'var(--radius-md)',
            color: 'var(--text-primary)',
            fontSize: '13px',
          }}
        />
        <button
          onClick={() => setVisible(!visible)}
          style={{
            padding: '8px 10px',
            background: 'var(--bg-tertiary)',
            border: '1px solid var(--border)',
            borderRadius: 'var(--radius-md)',
            color: 'var(--text-secondary)',
            fontSize: '12px',
            cursor: 'pointer',
          }}
        >
          {visible ? '隐藏' : '显示'}
        </button>
      </div>
    </div>
  );
}
