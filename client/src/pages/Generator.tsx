import { useState, useEffect, useRef } from 'react';
import { observer } from 'mobx-react-lite';
import { Button, message } from 'antd';
import { Icon } from '@iconify/react';
import AppLayout from '../components/layout/AppLayout';
import StyleSelector from '../components/generator/StyleSelector';
import ParameterPanel from '../components/generator/ParameterPanel';
import CreativeIntentPanel, {
  EMPTY_CREATIVE_INTENT,
  toCreativeIntentRequest,
  type CreativeIntentValue,
} from '../components/generator/CreativeIntentPanel';
import ModelSelector from '../components/generator/ModelSelector';
import GenerateButton from '../components/generator/GenerateButton';
import UsageGuide from '../components/results/UsageGuide';
import DownloadButton from '../components/results/DownloadButton';
import PianoRoll, { getTrackColor } from '../components/results/PianoRoll';
import GenerationWorkflow from '../components/common/GenerationWorkflow';
import ErrorAlert from '../components/common/ErrorAlert';
import { createGenerationRequestId, fetchStyles, generateBeat } from '../services/api-client';
import { aiStore, historyStore, generationStore, playerStore } from '../stores';
import { takePreviewPlan } from '../services/preview-bridge';
import type { CompositionPlan, StyleCategory, SubStyle, StyleCategoryGroup, GenerationRequest } from '../types/composition';
import logoUrl from '../assets/images/logo.png';

function getSubStyleName(categories: StyleCategoryGroup[], subStyleId?: string | null) {
  if (!subStyleId) return '';
  for (const category of categories) {
    const preset = category.subStyles.find(style => style.id === subStyleId);
    if (preset) return preset.name;
  }
  return subStyleId;
}

function getTrackName(track: CompositionPlan['tracks'][number]) {
  return track.instrument?.name || track.programName || track.name;
}

const Generator = observer(function Generator() {
  const [categories, setCategories] = useState<StyleCategoryGroup[]>([]);
  const [activeCategory, setActiveCategory] = useState<StyleCategory>('boom-bap');
  const [selectedSubStyle, setSelectedSubStyle] = useState<SubStyle | null>(null);
  const [selectedKeyRoot, setSelectedKeyRoot] = useState('D');
  const [selectedMode, setSelectedMode] = useState('major');
  const [bpm, setBpm] = useState(80);
  const [bars, setBars] = useState(8);
  const [creativeIntent, setCreativeIntent] = useState<CreativeIntentValue>({ ...EMPTY_CREATIVE_INTENT });
  const [midiView, setMidiView] = useState<'overview' | string>('overview');

  const selectedKey = `${selectedKeyRoot} ${selectedMode}`;
  const gen = generationStore;
  const [detailPlan, setDetailPlan] = useState<CompositionPlan | null>(null);
  const [generationRequestId, setGenerationRequestId] = useState<string>();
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
      setDetailPlan(null);
      const styleName = getSubStyleName(categories, gen.result.compositionPlan.meta.subStyle);
      playerStore.load(gen.result.compositionPlan, {
        source: 'generated',
        title: styleName,
        subtitle: `${gen.result.compositionPlan.meta.key} · ${gen.result.compositionPlan.meta.bpm} BPM · ${gen.result.compositionPlan.meta.bars} bars`,
        resultId: gen.result.id,
        fileName: gen.result.fileName,
      }).catch(() => {});
      historyStore.add(gen.result.compositionPlan).catch(() => {});
    }
  }, [categories, gen.result]);

  useEffect(() => {
    const plan = takePreviewPlan();
    if (plan) {
      processedResultRef.current = null;
      generationStore.reset();
      setDetailPlan(plan);
      document.querySelector('.main-content')?.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  const handleSubStyleSelect = (subStyleId: SubStyle) => {
    generationStore.reset();
    setDetailPlan(null);
    processedResultRef.current = null;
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
    const creativeIntentRequest = toCreativeIntentRequest(creativeIntent);
    const params: GenerationRequest = {
      style: activeCategory,
      subStyle: selectedSubStyle,
      key: selectedKey,
      bpm,
      bars,
      modelId: aiStore.selectedModelId,
      ...(creativeIntentRequest ? { creativeIntent: creativeIntentRequest } : {}),
    };
    const requestId = createGenerationRequestId();
    setGenerationRequestId(requestId);
    gen.setLoading();
    processedResultRef.current = null;
    try {
      const resp = await generateBeat(params, undefined, requestId);
      gen.setSuccess(resp);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : '生成失败';
      gen.setError(errorMessage);
    } finally {}
  };

  const selectedPreset = (() => {
    for (const category of categories) {
      const preset = category.subStyles.find(style => style.id === selectedSubStyle);
      if (preset) return preset;
    }
    return null;
  })();

  const activePlan = detailPlan || gen.result?.compositionPlan;
  const activeStyleName = getSubStyleName(categories, activePlan?.meta.subStyle || selectedSubStyle);
  const activeTrack = activePlan?.tracks.find(track => track.name === midiView) || null;
  const detailUsesCurrentPlayer = Boolean(activePlan && playerStore.currentPlan === activePlan);

  const loadActivePlanToPlayer = async () => {
    if (!activePlan || detailUsesCurrentPlayer) return;
    await playerStore.load(activePlan, {
      source: detailPlan ? 'detail' : 'generated',
      title: activeStyleName || activePlan.meta.subStyle,
      subtitle: `${activePlan.meta.key} · ${activePlan.meta.bpm} BPM · ${activePlan.meta.bars} bars`,
      resultId: gen.result && activePlan === gen.result.compositionPlan ? gen.result.id : undefined,
      fileName: gen.result && activePlan === gen.result.compositionPlan ? gen.result.fileName : undefined,
    });
  };

  const handleToggleSolo = (trackName: string) => {
    loadActivePlanToPlayer()
      .then(() => playerStore.toggleSolo(trackName))
      .catch(() => {});
  };

  const handleToggleMute = (trackName: string) => {
    loadActivePlanToPlayer()
      .then(() => playerStore.toggleMute(trackName))
      .catch(() => {});
  };

  const handlePlayActivePlan = () => {
    if (!activePlan) return;
    if (detailUsesCurrentPlayer) {
      playerStore.play();
      return;
    }
    playerStore.loadAndPlay(activePlan, {
      source: detailPlan ? 'detail' : 'generated',
      title: activeStyleName || activePlan.meta.subStyle,
      subtitle: `${activePlan.meta.key} · ${activePlan.meta.bpm} BPM · ${activePlan.meta.bars} bars`,
      resultId: gen.result && activePlan === gen.result.compositionPlan ? gen.result.id : undefined,
      fileName: gen.result && activePlan === gen.result.compositionPlan ? gen.result.fileName : undefined,
    }).catch(() => {});
  };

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
          <CreativeIntentPanel value={creativeIntent} onChange={setCreativeIntent} />
          <GenerateButton
            onClick={handleGenerate}
            loading={gen.state === 'loading'}
            disabled={!selectedSubStyle || !aiStore.selectedModelId}
          />
        </div>
      }
    >
      <main className="main-content">
        {gen.state === 'idle' && !detailPlan && (
          <div className="main-content__idle">
            <img src={logoUrl} alt="Beat Loop" className="main-content__logo" />
            <div className="main-content__idle-title">选择一种风格开始创作</div>
            <div className="main-content__idle-sub">在左侧搜索艺人、氛围或声音特征，AI 会先选择乐器，再生成对应的 MIDI 轨道</div>
          </div>
        )}

        {gen.state === 'loading' && (
          <GenerationWorkflow
            requestId={generationRequestId}
            styleName={selectedPreset?.name || selectedSubStyle || undefined}
            musicKey={selectedKey}
            bpm={bpm}
            bars={bars}
          />
        )}

        {gen.state === 'error' && (
          <ErrorAlert message={gen.error || '生成失败'} onRetry={handleGenerate} />
        )}

        {gen.state !== 'loading' && gen.state !== 'error' && activePlan && (
          <div className="main-content__results beat-workbench">
            <section className="beat-workbench__top">
              <div className="beat-workbench__detail">
                <div className="beat-workbench__header">
                  <div>
                    <span className="beat-workbench__eyebrow">当前完整 Beat</span>
                    <h2>{activeStyleName || activePlan.meta.subStyle}</h2>
                    <p>{activePlan.meta.key} · {activePlan.meta.bpm} BPM · {activePlan.meta.bars} 小节 · {activePlan.tracks.length} 轨道</p>
                  </div>
                  <div className="beat-workbench__actions">
                    <Button icon={<Icon icon="mdi:play-circle-outline" />} onClick={handlePlayActivePlan}>
                      播放
                    </Button>
                    <DownloadButton
                      id={gen.result && activePlan === gen.result.compositionPlan ? gen.result.id : undefined}
                      fileName={gen.result && activePlan === gen.result.compositionPlan ? gen.result.fileName : undefined}
                      meta={gen.result && activePlan === gen.result.compositionPlan ? gen.result.meta : undefined}
                      compositionPlan={activePlan}
                    />
                  </div>
                </div>

                {activePlan.chordProgression.length > 0 && (
                  <div className="beat-workbench__chords">
                    <div>
                      {activePlan.chordProgression.map((chord, index) => (
                        <b key={`${chord.chord}-${index}`}>{chord.chord}</b>
                      ))}
                    </div>
                  </div>
                )}

                <div className="beat-workbench__tracks">
                  {activePlan.tracks.map(track => (
                    (() => {
                      const isSoloed = detailUsesCurrentPlayer && playerStore.soloTracks.has(track.name);
                      const isMuted = detailUsesCurrentPlayer && playerStore.muteTracks.has(track.name);
                      return (
                    <div
                      key={track.name}
                      role="button"
                      tabIndex={0}
                      className={`beat-workbench-track${midiView === track.name ? ' beat-workbench-track--active' : ''}${isMuted ? ' beat-workbench-track--muted' : ''}${isSoloed ? ' beat-workbench-track--soloed' : ''}`}
                      onClick={() => setMidiView(track.name)}
                      onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); setMidiView(track.name); } }}
                    >
                      <span className="beat-workbench-track__dot" style={{ background: getTrackColor(track.type) }} />
                      <span className="beat-workbench-track__body">
                        <strong>{getTrackName(track)}</strong>
                        <small>{track.midiChannel === 9 ? 'Ch.10' : `Ch.${track.midiChannel + 1}`}</small>
                      </span>
                      <span className="beat-workbench-track__actions">
                        <span
                          role="button"
                          tabIndex={0}
                          className={`beat-workbench-track__action${isSoloed ? ' is-solo' : ''}`}
                          title="Solo"
                          onClick={(event) => { event.stopPropagation(); handleToggleSolo(track.name); }}
                          onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); event.stopPropagation(); handleToggleSolo(track.name); } }}
                        >
                          S
                        </span>
                        <span
                          role="button"
                          tabIndex={0}
                          className={`beat-workbench-track__action${isMuted ? ' is-mute' : ''}`}
                          title="Mute"
                          onClick={(event) => { event.stopPropagation(); handleToggleMute(track.name); }}
                          onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); event.stopPropagation(); handleToggleMute(track.name); } }}
                        >
                          M
                        </span>
                      </span>
                    </div>
                      );
                    })()
                  ))}
                </div>
              </div>

              <div className="beat-workbench__guide">
                <div className="beat-workbench__guide-title">
                  <Icon icon="mdi:playlist-music-outline" />
                  制作建议
                </div>
                <UsageGuide guide={activePlan.usageGuide} />
              </div>
            </section>

            <section className="beat-workbench__midi">
              <div className="beat-workbench__midi-header">
                <div>
                  <span>MIDI 总览</span>
                  <p>{midiView === 'overview' ? '全部轨道' : getTrackName(activeTrack || activePlan.tracks[0])}</p>
                </div>
                <div className="beat-workbench__tabs">
                  <button
                    type="button"
                    className={midiView === 'overview' ? 'is-active' : ''}
                    onClick={() => setMidiView('overview')}
                  >
                    总览
                  </button>
                  {activePlan.tracks.map(track => (
                    <button
                      key={track.name}
                      type="button"
                      className={midiView === track.name ? 'is-active' : ''}
                      onClick={() => setMidiView(track.name)}
                    >
                      {track.instrument?.name || track.programName || track.name}
                    </button>
                  ))}
                </div>
              </div>
              <PianoRoll
                tracks={activePlan.tracks}
                bars={activePlan.meta.bars}
                bpm={activePlan.meta.bpm}
                filterTrack={midiView === 'overview' ? undefined : midiView}
                playheadBeat={detailUsesCurrentPlayer ? playerStore.currentBeat : 0}
                showPlayhead={detailUsesCurrentPlayer}
                midiId={gen.result && activePlan === gen.result.compositionPlan ? gen.result.id : undefined}
                midiFileName={gen.result && activePlan === gen.result.compositionPlan ? gen.result.fileName : undefined}
                compositionPlan={activePlan}
              />
            </section>
          </div>
        )}
      </main>
    </AppLayout>
  );
});

export default Generator;
