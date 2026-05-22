import { useState, useEffect, useRef } from 'react';
import { observer } from 'mobx-react-lite';
import { Icon } from '@iconify/react';
import AppLayout from '../components/layout/AppLayout';
import StyleSelector from '../components/generator/StyleSelector';
import ParameterPanel from '../components/generator/ParameterPanel';
import ModelSelector from '../components/generator/ModelSelector';
import GenerateButton from '../components/generator/GenerateButton';
import PreviewPlayer from '../components/results/PreviewPlayer';
import TrackList from '../components/results/TrackList';
import UsageGuide from '../components/results/UsageGuide';
import DownloadButton from '../components/results/DownloadButton';
import LoadingSpinner from '../components/common/LoadingSpinner';
import ErrorAlert from '../components/common/ErrorAlert';
import { usePreview } from '../hooks/usePreview';
import { fetchStyles, generateBeat } from '../services/api-client';
import { aiStore, historyStore, generationStore, userStore } from '../stores';
import { takePreviewPlan } from '../services/preview-bridge';
import type { StyleCategory, SubStyle, StyleCategoryGroup, GenerationRequest } from '../types/composition';
import logoUrl from '../assets/images/logo.png';

const Generator = observer(function Generator() {
  const [categories, setCategories] = useState<StyleCategoryGroup[]>([]);
  const [activeCategory, setActiveCategory] = useState<StyleCategory>('boom-bap');
  const [selectedSubStyle, setSelectedSubStyle] = useState<SubStyle | null>(null);
  const [selectedKeyRoot, setSelectedKeyRoot] = useState('D');
  const [selectedMode, setSelectedMode] = useState('major');
  const [bpm, setBpm] = useState(80);
  const [bars, setBars] = useState(8);

  const selectedKey = `${selectedKeyRoot} ${selectedMode}`;

  const gen = generationStore;
  const preview = usePreview();
  const processedResultRef = useRef<unknown>(null);

  useEffect(() => {
    fetchStyles().then(d => setCategories(d.categories)).catch(() => {});
  }, []);

  // Load result into preview + save history ONCE per result
  useEffect(() => {
    if (gen.result?.compositionPlan && gen.result !== processedResultRef.current) {
      processedResultRef.current = gen.result;
      preview.load(gen.result.compositionPlan);
      historyStore.add(gen.result.compositionPlan).catch(() => {});
    }
  }, [gen.result]);

  // Load preview from history if navigated from history page
  useEffect(() => {
    const plan = takePreviewPlan();
    if (plan) {
      processedResultRef.current = null;
      preview.load(plan);
      document.querySelector('.main-content')?.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  const handleSubStyleSelect = (subStyleId: SubStyle) => {
    setSelectedSubStyle(subStyleId);
    for (const cat of categories) {
      const preset = cat.subStyles.find(s => s.id === subStyleId);
      if (preset) {
        setBpm(preset.bpm.default);
        const rawKey = preset.keys[0] || 'D minor';
        const parts = rawKey.split(/\s+/);
        const flatToSharp: Record<string, string> = { Db: 'C#', Eb: 'D#', Gb: 'F#', Ab: 'G#', Bb: 'A#' };
        setSelectedKeyRoot(flatToSharp[parts[0]] || parts[0] || 'D');
        setSelectedMode(parts[1] === 'major' ? 'major' : 'minor');
        break;
      }
    }
  };

  const handleGenerate = async () => {
    if (!selectedSubStyle || !aiStore.selectedModelId) return;
    const params: GenerationRequest = {
      style: activeCategory, subStyle: selectedSubStyle, key: selectedKey, bpm, bars,
      modelId: aiStore.selectedModelId,
    };
    gen.setLoading();
    processedResultRef.current = null;
    try {
      const resp = await generateBeat(params, userStore.authHeaders);
      gen.setSuccess(resp);
    } catch (err) {
      gen.setError(err instanceof Error ? err.message : 'Unknown error');
    }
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
      leftSidebar={
        <div className="sidebar-content">
          <StyleSelector categories={categories} activeCategory={activeCategory}
            onCategoryChange={setActiveCategory} selectedSubStyle={selectedSubStyle}
            onSubStyleSelect={handleSubStyleSelect} />
        </div>
      }
      rightSidebar={
        <div className="sidebar-content">
          <ModelSelector />
          <ParameterPanel keyRoot={selectedKeyRoot} mode={selectedMode}
            onKeyChange={(k, m) => { setSelectedKeyRoot(k); setSelectedMode(m); }}
            bpm={bpm} bars={bars} onBpmChange={setBpm} onBarsChange={setBars}
            recommendedKeys={selectedPreset?.keys} bpmRange={selectedPreset?.bpm.range} />
          <GenerateButton onClick={handleGenerate} loading={gen.state === 'loading'}
            disabled={!selectedSubStyle || !aiStore.selectedModelId} />
        </div>
      }
    >
      <main className="main-content">
        {gen.state === 'idle' && !preview.loadedPlan && (
          <div className="main-content__idle">
            <img src={logoUrl} alt="Beat Loop" className="main-content__logo" />
            <div className="main-content__idle-title">选择一种风格开始创作</div>
            <div className="main-content__idle-sub">在左侧选择 Boom Bap 或 Trap，然后挑选一个子风格</div>
          </div>
        )}
        {gen.state === 'loading' && <LoadingSpinner message="AI 正在作曲中..." subMessage="根据你的风格选择，AI 正在编排和弦、旋律和鼓组" />}
        {gen.state === 'error' && <ErrorAlert message={gen.error || '生成失败'} onRetry={handleGenerate} />}
        {(gen.state === 'success' && gen.result) && (
          <div className="main-content__results">
            <PreviewPlayer isPlaying={preview.isPlaying} currentBeat={preview.currentBeat}
              totalBeats={gen.result.compositionPlan.meta.bars * gen.result.compositionPlan.meta.timeSignature.numerator}
              bpm={gen.result.compositionPlan.meta.bpm} loop={preview.loop}
              onPlay={preview.play} onPause={preview.pause} onStop={preview.stop} onLoopToggle={() => preview.setLoop(!preview.loop)} />
            <TrackList tracks={gen.result.compositionPlan.tracks} soloTracks={preview.soloTracks}
              muteTracks={preview.muteTracks} onSolo={preview.toggleSolo} onMute={preview.toggleMute}
              chordProgression={gen.result.compositionPlan.chordProgression}
              bars={gen.result.compositionPlan.meta.bars} bpm={gen.result.compositionPlan.meta.bpm} />
            <UsageGuide guide={gen.result.compositionPlan.usageGuide} />
            <DownloadButton id={gen.result.id} fileName={gen.result.fileName} meta={gen.result.meta} />
          </div>
        )}
        {/* Show preview from history — loadedPlan set but no gen.result */}
        {preview.loadedPlan && !gen.result && (
          <div className="main-content__results">
            <PreviewPlayer isPlaying={preview.isPlaying} currentBeat={preview.currentBeat}
              totalBeats={preview.loadedPlan.meta.bars * preview.loadedPlan.meta.timeSignature.numerator}
              bpm={preview.loadedPlan.meta.bpm} loop={preview.loop}
              onPlay={preview.play} onPause={preview.pause} onStop={preview.stop} onLoopToggle={() => preview.setLoop(!preview.loop)} />
            <TrackList tracks={preview.loadedPlan.tracks} soloTracks={preview.soloTracks}
              muteTracks={preview.muteTracks} onSolo={preview.toggleSolo} onMute={preview.toggleMute}
              chordProgression={preview.loadedPlan.chordProgression}
              bars={preview.loadedPlan.meta.bars} bpm={preview.loadedPlan.meta.bpm} />
            <UsageGuide guide={preview.loadedPlan.usageGuide} />
          </div>
        )}
      </main>
    </AppLayout>
  );
});

export default Generator;
