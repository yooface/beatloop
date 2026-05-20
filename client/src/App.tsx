import { useState, useEffect } from 'react';
import { observer } from 'mobx-react-lite';
import { ConfigProvider, theme as antTheme } from 'antd';
import { Icon } from '@iconify/react';
import AppLayout from './components/layout/AppLayout';
import Header from './components/layout/Header';
import StyleSelector from './components/generator/StyleSelector';
import ParameterPanel from './components/generator/ParameterPanel';
import APIKeyInput from './components/generator/APIKeyInput';
import AIProviderSelector from './components/generator/AIProviderSelector';
import GenerateButton from './components/generator/GenerateButton';
import PreviewPlayer from './components/results/PreviewPlayer';
import TrackList from './components/results/TrackList';
import UsageGuide from './components/results/UsageGuide';
import DownloadButton from './components/results/DownloadButton';
import LoadingSpinner from './components/common/LoadingSpinner';
import ErrorAlert from './components/common/ErrorAlert';
import { useGeneration } from './hooks/useGeneration';
import { usePreview } from './hooks/usePreview';
import { fetchStyles } from './services/api-client';
import { aiStore } from './stores';
import type { StyleCategory, SubStyle, StyleCategoryGroup } from './types/composition';
import './App.scss';

const App = observer(function App() {
  // Style data
  const [categories, setCategories] = useState<StyleCategoryGroup[]>([]);
  const [activeCategory, setActiveCategory] = useState<StyleCategory>('boom-bap');
  const [selectedSubStyle, setSelectedSubStyle] = useState<SubStyle | null>(null);

  // Parameters
  const [selectedKey, setSelectedKey] = useState('D minor');
  const [bpm, setBpm] = useState(80);
  const [bars, setBars] = useState(8);

  // Generation
  const gen = useGeneration();
  const preview = usePreview();

  // Load styles on mount
  useEffect(() => {
    fetchStyles()
      .then(data => setCategories(data.categories))
      .catch(() => {/* server not ready yet */});
  }, []);

  // Load preview when result arrives
  useEffect(() => {
    if (gen.result?.compositionPlan) {
      preview.load(gen.result.compositionPlan);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gen.result]);

  // Update params when sub-style changes
  const handleSubStyleSelect = (subStyleId: SubStyle) => {
    setSelectedSubStyle(subStyleId);
    for (const cat of categories) {
      const preset = cat.subStyles.find(s => s.id === subStyleId);
      if (preset) {
        setBpm(preset.bpm.default);
        setSelectedKey(preset.keys[0] || 'D minor');
        break;
      }
    }
  };

  const handleGenerate = () => {
    if (!selectedSubStyle || !aiStore.apiKey) return;
    gen.generate({
      style: activeCategory,
      subStyle: selectedSubStyle,
      key: selectedKey,
      bpm,
      bars,
      provider: aiStore.provider,
      apiKey: aiStore.apiKey,
      model: aiStore.model || undefined,
      customEndpoint: aiStore.provider === 'compatible' ? aiStore.endpoint : undefined,
    });
  };

  const selectedPreset = (() => {
    for (const cat of categories) {
      const p = cat.subStyles.find(s => s.id === selectedSubStyle);
      if (p) return p;
    }
    return null;
  })();

  return (
    <ConfigProvider
      theme={{
        algorithm: antTheme.darkAlgorithm,
        token: {
          colorPrimary: '#1DB954',
          borderRadius: 6,
          colorBgContainer: '#1E1E1E',
          colorBgLayout: '#121212',
        },
      }}
    >
      <AppLayout
        leftSidebar={
          <div className="sidebar-content">
            <StyleSelector
              categories={categories}
              activeCategory={activeCategory}
              onCategoryChange={setActiveCategory}
              selectedSubStyle={selectedSubStyle}
              onSubStyleSelect={handleSubStyleSelect}
            />
          </div>
        }
        rightSidebar={
          <div className="sidebar-content">
            <APIKeyInput value={aiStore.apiKey} onChange={aiStore.setApiKey} />
            <AIProviderSelector
              provider={aiStore.provider}
              onChange={aiStore.setProvider}
              model={aiStore.model}
              onModelChange={aiStore.setModel}
              endpoint={aiStore.endpoint}
              onEndpointChange={aiStore.setEndpoint}
            />
            <ParameterPanel
              selectedKey={selectedKey}
              bpm={bpm}
              bars={bars}
              onKeyChange={setSelectedKey}
              onBpmChange={setBpm}
              onBarsChange={setBars}
              recommendedKeys={selectedPreset?.keys}
              bpmRange={selectedPreset?.bpm.range}
            />
            <GenerateButton
              onClick={handleGenerate}
              loading={gen.state === 'loading'}
              disabled={!selectedSubStyle || !aiStore.apiKey}
            />
          </div>
        }
      >
        <Header />
        <main className="main-content">
          {gen.state === 'idle' && (
            <div className="main-content__idle">
              <Icon icon="ph:music-notes-fill" width={56} height={56} style={{ color: 'var(--text-tertiary)' }} />
              <div className="main-content__idle-title">选择一种风格开始创作</div>
              <div className="main-content__idle-sub">在左侧选择 Boom Bap 或 Trap，然后挑选一个子风格</div>
            </div>
          )}

          {gen.state === 'loading' && (
            <LoadingSpinner message="AI 正在作曲中..." subMessage="根据你的风格选择，AI 正在编排和弦、旋律和鼓组" />
          )}

          {gen.state === 'error' && (
            <ErrorAlert
              message={gen.error || '生成失败'}
              onRetry={handleGenerate}
            />
          )}

          {gen.state === 'success' && gen.result && (
            <div className="main-content__results">
              <PreviewPlayer
                isPlaying={preview.isPlaying}
                currentBeat={preview.currentBeat}
                totalBeats={gen.result.compositionPlan.meta.bars * gen.result.compositionPlan.meta.timeSignature.numerator}
                bpm={gen.result.compositionPlan.meta.bpm}
                onPlay={preview.play}
                onPause={preview.pause}
                onStop={preview.stop}
              />
              <TrackList
                tracks={gen.result.compositionPlan.tracks}
                soloTracks={preview.soloTracks}
                muteTracks={preview.muteTracks}
                onSolo={preview.toggleSolo}
                onMute={preview.toggleMute}
                chordProgression={gen.result.compositionPlan.chordProgression}
              />
              <UsageGuide guide={gen.result.compositionPlan.usageGuide} />
              <DownloadButton
                id={gen.result.id}
                fileName={gen.result.fileName}
                meta={gen.result.meta}
              />
            </div>
          )}
        </main>
      </AppLayout>
    </ConfigProvider>
  );
});

export default App;
