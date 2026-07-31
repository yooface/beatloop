import { Tabs } from 'antd';
import { Icon } from '@iconify/react';
import { useNavigate } from 'react-router-dom';
import StyleManager from '../../../admin/src/pages/StyleManager';
import OneShotManager from '../../../admin/src/pages/OneShotManager';
import PromptEditor from '../../../admin/src/pages/PromptEditor';
import './LocalLibrary.scss';

export default function LocalLibrary() {
  const navigate = useNavigate();

  return (
    <main className="local-library">
      <div className="local-library__heading">
        <div className="local-library__heading-copy">
          <h1>本地素材库</h1>
          <p>管理当前设备上的风格、MIDI DSL、鼓 MIDI Kit、One-shot 与生成提示词。</p>
        </div>
        <button type="button" className="local-library__back" onClick={() => navigate('/')}>
          <Icon icon="mdi:arrow-left" /> 返回 Beat 灵感
        </button>
      </div>
      <Tabs
        className="local-library__tabs"
        items={[
          { key: 'styles', label: '风格管理', children: <StyleManager /> },
          { key: 'one-shots', label: 'One-shot 音色库', children: <OneShotManager /> },
          { key: 'prompts', label: 'Prompt 管理', children: <PromptEditor /> },
        ]}
      />
    </main>
  );
}
