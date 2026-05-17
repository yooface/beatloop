import React, { useState, useEffect } from 'react';
import { Icon } from '@iconify/react';
import AppLayout from './components/layout/AppLayout';
import Header from './components/layout/Header';
import Sidebar from './components/layout/Sidebar';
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
import { useLocalStorage } from './hooks/useLocalStorage';
import { fetchStyles } from './services/api-client';
import type { StyleCategory, SubStyle, StyleCategoryGroup, AIProvider } from 'shared';

export default function App() {
  // Style data
  const [categories, setCategories] = useState<StyleCategoryGroup[]>([]);
  const [activeCategory, setActiveCategory] = useState<StyleCategory>('boom-bap');
  const [selectedSubStyle, setSelectedSubStyle] = useState<SubStyle | null>(null);

  // Parameters
  const [key, setKey] = useState('D minor');
  const [bpm, setBpm] = useState(80);
  const [bars, setBars] = useState(8);

  // AI config
  const [provider, setProvider] = useState<AIProvider>('claude');
  const [apiKey, setApiKey] = useLocalStorage<string>('beat-inspiration-api-key', '');
  const [model, setModel] = useState('');
  const [customEndpoint, setCustomEndpoint] = useLocalStorage<string>('beat-inspiration-endpoint', 'https://api.deepseek.com/v1/chat/completions');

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
  }, [gen.result, preview]);

  // Update params when sub-style changes
  const handleSubStyleSelect = (subStyleId: SubStyle) => {
    setSelectedSubStyle(subStyleId);
    // Find preset and update defaults
    for (const cat of categories) {
      const preset = cat.subStyles.find(s => s.id === subStyleId);
      if (preset) {
        setBpm(preset.bpm.default);
        setKey(preset.keys[0] || 'D minor');
        break;
      }
    }
  };

  const handleGenerate = () => {
    if (!selectedSubStyle || !apiKey) return;
    gen.generate({
      style: activeCategory,
      subStyle: selectedSubStyle,
      key,
      bpm,
      bars,
      provider,
      apiKey,
      model: model || undefined,
      customEndpoint: provider === 'compatible' ? customEndpoint : undefined,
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
    <AppLayout
      sidebar={
        <Sidebar>
          <APIKeyInput value={apiKey} onChange={setApiKey} />
          <AIProviderSelector
            provider={provider}
            onChange={setProvider}
            model={model}
            onModelChange={setModel}
            endpoint={customEndpoint}
            onEndpointChange={setCustomEndpoint}
          />
          <StyleSelector
            categories={categories}
            activeCategory={activeCategory}
            onCategoryChange={setActiveCategory}
            selectedSubStyle={selectedSubStyle}
            onSubStyleSelect={handleSubStyleSelect}
          />
          <ParameterPanel
            key={key}
            bpm={bpm}
            bars={bars}
            onKeyChange={setKey}
            onBpmChange={setBpm}
            onBarsChange={setBars}
            recommendedKeys={selectedPreset?.keys}
            bpmRange={selectedPreset?.bpm.range}
          />
          <GenerateButton
            onClick={handleGenerate}
            loading={gen.state === 'loading'}
            disabled={!selectedSubStyle || !apiKey}
          />
        </Sidebar>
      }
    >
      <Header />
      <main style={{ flex: 1, overflow: 'auto', padding: '24px' }}>
        {gen.state === 'idle' && (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '60vh', color: 'var(--text-tertiary)', flexDirection: 'column', gap: 16 }}>
            <Icon icon="ph:music-notes-fill" width={56} height={56} style={{ color: 'var(--text-tertiary)' }} />
            <div style={{ fontSize: '18px', color: 'var(--text-secondary)' }}>选择一种风格开始创作</div>
            <div style={{ fontSize: '14px' }}>在左侧选择 Boom Bap 或 Trap，然后挑选一个子风格</div>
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
          <div style={{ display: 'flex', flexDirection: 'column', gap: 24, maxWidth: 900, margin: '0 auto' }}>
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
  );
}
