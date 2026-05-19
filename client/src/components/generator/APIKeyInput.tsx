import { useState } from 'react';
import { Input, Button } from 'antd';
import { EyeOutlined, EyeInvisibleOutlined } from '@ant-design/icons';
import './APIKeyInput.scss';

interface Props {
  value: string;
  onChange: (val: string) => void;
}

export default function APIKeyInput({ value, onChange }: Props) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="api-key-input">
      <label className="api-key-input__label">AI API Key</label>
      <div className="api-key-input__row">
        <Input
          type={visible ? 'text' : 'password'}
          value={value}
          onChange={e => onChange(e.target.value)}
          placeholder="sk-..."
          className="api-key-input__input"
        />
        <Button
          icon={visible ? <EyeInvisibleOutlined /> : <EyeOutlined />}
          onClick={() => setVisible(!visible)}
          className="api-key-input__toggle"
        />
      </div>
    </div>
  );
}
