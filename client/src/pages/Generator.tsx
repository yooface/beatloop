import { useState, useEffect, useRef } from 'react';
import { observer } from 'mobx-react-lite';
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
    fetchStyles().then(data => {
      setCategories(data.categories);
      if (data.categories.length > 0) {
        setActiveCategory(data.categories[0].id);
      }
    }).catch(() => {});
  }, []);

  useEffect(() => {
    if (gen.result?.compositionPlan && gen.result !== processedResultRef.current) {
      processedResultRef.current = gen.result;
      preview.load(gen.result.compositionPlan);
      historyStore.add(gen.result.compositionPlan).catch(() => {});
    }
  }, [gen.result]);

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
    for (const category of categories) {
      const preset = category.subStyles.find(style => style.id === subStyleId);
      if (preset) {
        setActiveCategory(category.id);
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
      style: activeCategory,
      subStyle: selectedSubStyle,
      key: selectedKey,
      bpm,
      bars,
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
    for (const category of categories) {
      const preset = category.subStyles.find(style => style.id === selectedSubStyle);
      if (preset) return preset;
    }
    return null;
  })();

  const activePlan = gen.result?.compositionPlan || preview.loadedPlan;

  return (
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
          <ModelSelector />
          <ParameterPanel
            keyRoot={selectedKeyRoot}
            mode={selectedMode}
            onKeyChange={(keyRoot, mode) => { setSelectedKeyRoot(keyRoot); setSelectedMode(mode); }}
            bpm={bpm}
            bars={bars}
            onBpmChange={setBpm}
            onBarsChange={setBars}
            recommendedKeys={selectedPreset?.keys}
            bpmRange={selectedPreset?.bpm.range}
          />
          <GenerateButton
            onClick={handleGenerate}
            loading={gen.state === 'loading'}
            disabled={!selectedSubStyle || !aiStore.selectedModelId}
          />
        </div>
      }
    >
      <main className="main-content">
        {gen.state === 'idle' && !preview.loadedPlan && (
          <div className="main-content__idle">
            <img src={logoUrl} alt="Beat Loop" className="main-content__logo" />
            <div className="main-content__idle-title">选择一种风格开始创作</div>
            <div className="main-content__idle-sub">在左侧搜索艺人、氛围或声音特征，AI 会先选择乐器，再生成对应的 MIDI 轨道</div>
          </div>
        )}

        {gen.state === 'loading' && (
          <LoadingSpinner
            message="AI 正在制作 Beat..."
            subMessage="正在根据风格选择乐器、设计轨道功能并生成 MIDI 草稿"
          />
        )}

        {gen.state === 'error' && (
          <ErrorAlert message={gen.error || '生成失败'} onRetry={handleGenerate} />
        )}

        {gen.state === 'success' && gen.result && activePlan && (
          <div className="main-content__results">
            <PreviewPlayer
              isPlaying={preview.isPlaying}
              currentBeat={preview.currentBeat}
              totalBeats={activePlan.meta.bars * activePlan.meta.timeSignature.numerator}
              bpm={activePlan.meta.bpm}
              loop={preview.loop}
              onPlay={preview.play}
              onPause={preview.pause}
              onSeek={preview.seek}
              onLoopToggle={() => preview.setLoop(!preview.loop)}
            />
            <TrackList
              tracks={activePlan.tracks}
              soloTracks={preview.soloTracks}
              muteTracks={preview.muteTracks}
              onSolo={preview.toggleSolo}
              onMute={preview.toggleMute}
              chordProgression={activePlan.chordProgression}
              bars={activePlan.meta.bars}
              bpm={activePlan.meta.bpm}
            />
            <UsageGuide guide={activePlan.usageGuide} />
            <DownloadButton id={gen.result.id} fileName={gen.result.fileName} meta={gen.result.meta} />
          </div>
        )}

        {preview.loadedPlan && !gen.result && (
          <div className="main-content__results">
            <PreviewPlayer
              isPlaying={preview.isPlaying}
              currentBeat={preview.currentBeat}
              totalBeats={preview.loadedPlan.meta.bars * preview.loadedPlan.meta.timeSignature.numerator}
              bpm={preview.loadedPlan.meta.bpm}
              loop={preview.loop}
              onPlay={preview.play}
              onPause={preview.pause}
              onSeek={preview.seek}
              onLoopToggle={() => preview.setLoop(!preview.loop)}
            />
            <TrackList
              tracks={preview.loadedPlan.tracks}
              soloTracks={preview.soloTracks}
              muteTracks={preview.muteTracks}
              onSolo={preview.toggleSolo}
              onMute={preview.toggleMute}
              chordProgression={preview.loadedPlan.chordProgression}
              bars={preview.loadedPlan.meta.bars}
              bpm={preview.loadedPlan.meta.bpm}
            />
            <UsageGuide guide={preview.loadedPlan.usageGuide} />
          </div>
        )}
      </main>
    </AppLayout>
  );
});

export default Generator;
