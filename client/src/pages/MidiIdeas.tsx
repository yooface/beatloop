import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Button, Tag, Tooltip, message } from 'antd';
import { Icon } from '@iconify/react';
import { observer } from 'mobx-react-lite';
import AppLayout from '../components/layout/AppLayout';
import StyleSelector from '../components/generator/StyleSelector';
import ModelSelector from '../components/generator/ModelSelector';
import ParameterPanel from '../components/generator/ParameterPanel';
import CreativeIntentPanel, {
  EMPTY_CREATIVE_INTENT,
  toCreativeIntentRequest,
  toCreativeIntentValue,
  type CreativeIntentValue,
} from '../components/generator/CreativeIntentPanel';
import GenerateButton from '../components/generator/GenerateButton';
import PianoRoll from '../components/results/PianoRoll';
import GenerationWorkflow from '../components/common/GenerationWorkflow';
import ErrorAlert from '../components/common/ErrorAlert';
import { aiStore, historyStore, midiIdeasStore, playerStore } from '../stores';
import { createGenerationRequestId, fetchStyles, generateMidiIdeas } from '../services/api-client';
import { ideaIdFromHistoryItem, takeIdeaHistoryGroup } from '../services/midi-ideas-bridge';
import type {
  CompositionPlan,
  CompositionTrack,
  CreativeIntent,
  MidiIdea,
  MidiIdeaGenerateRequest,
  StyleCategory,
  StyleCategoryGroup,
  SubStyle,
} from '../types/composition';
import type { HistoryItem } from '../stores/history.store';
import logoUrl from '../assets/images/logo.png';
import './MidiIdeas.scss';

type DrumPreviewResponse = {
  kits?: DrumPreviewKit[];
};

type DrumPreviewKit = {
  id: string;
  name: string;
  label: string;
  tracks: CompositionTrack[];
};

type IdeaGenerationMeta = {
  provider?: string;
  model?: string;
  tokensUsed?: number;
  generationTimeMs?: number;
};

const IDEA_NOTE_COLORS = [
  '#1DB954',
  '#2F80ED',
  '#F2994A',
  '#BB6BD9',
  '#00A6A6',
  '#EB5757',
  '#F2C94C',
  '#6FCF97',
  '#56CCF2',
  '#FF6F91',
];

function ideaNoteColor(idea?: MidiIdea | null) {
  if (!idea) return undefined;
  const seed = `${idea.id}|${idea.title}|${idea.instrument?.programName || ''}`;
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return IDEA_NOTE_COLORS[hash % IDEA_NOTE_COLORS.length];
}

function ideaToPlan(
  idea: MidiIdea,
  style: string,
  subStyle: string,
  generationMeta?: IdeaGenerationMeta,
  creativeIntent?: CreativeIntent,
): CompositionPlan {
  const tracks: CompositionTrack[] = [];
  const layout = idea.layout || 'melody_with_context';
  const isIntegratedLayout = layout === 'integrated' || layout === 'integrated_chord_melody' || layout === 'arp_with_topline';

  if (layout === 'melody_with_context' && idea.contextInstrument && idea.chordNotes && idea.chordNotes.length > 0) {
    tracks.push({
      name: `${idea.contextInstrument.programName} - Context`,
      type: 'chords',
      kind: 'melodic',
      instrument: {
        name: idea.contextInstrument.programName,
        family: idea.contextInstrument.family || 'harmony',
        program: idea.contextInstrument.program,
        programName: idea.contextInstrument.programName,
      },
      role: 'chords',
      importance: 'support',
      density: 'sparse',
      behavior: 'Optional chord context for this melody idea.',
      midiChannel: 1,
      program: idea.contextInstrument.program,
      programName: idea.contextInstrument.programName,
      notes: idea.chordNotes,
    });
  }

  tracks.push({
    name: `${idea.instrument.programName} - ${idea.title}`,
    type: isIntegratedLayout ? 'chords' : 'melody',
    kind: 'melodic',
    instrument: {
      name: idea.instrument.programName,
      family: idea.instrument.family || 'melodic',
      program: idea.instrument.program,
      programName: idea.instrument.programName,
    },
    role: isIntegratedLayout ? 'lead+harmony' : 'lead',
    importance: 'primary',
    density: idea.melodyNotes.length / Math.max(1, idea.bars) <= 4 ? 'sparse' : 'medium',
    behavior: idea.description || 'Standalone melody/chord beat idea.',
    midiChannel: 0,
    program: idea.instrument.program,
    programName: idea.instrument.programName,
    notes: layout === 'integrated' || layout === 'integrated_chord_melody'
      ? [...(idea.chordNotes || []), ...idea.melodyNotes].sort((a, b) => a.beat - b.beat)
      : idea.melodyNotes,
  });

  return {
    meta: {
      style,
      subStyle,
      bpm: idea.bpm,
      key: idea.key,
      timeSignature: { numerator: 4, denominator: 4 },
      bars: idea.bars,
      ppq: 480,
      swing: 0,
    },
    chordProgression: idea.chordProgression,
    tracks,
    creativeIntent,
    usageGuide: {
      perTrack: [],
      overallNotes: idea.description,
    },
    ideaDetails: {
      id: idea.id,
      title: idea.title,
      description: idea.description,
      loopType: idea.loopType,
      layout: idea.layout,
      voicingStyle: idea.voicingStyle,
      moodTags: idea.moodTags,
      productionNotes: idea.productionNotes,
      dawTips: idea.dawTips,
      vstSuggestions: idea.vstSuggestions,
      instrumentChoice: idea.instrumentChoice,
      primaryInstrument: idea.instrument,
    },
    generationMeta,
  };
}

async function downloadIdea(idea: MidiIdea, plan: CompositionPlan, authHeaders?: Record<string, string>) {
  const resp = await fetch('/api/generate/download-from-json', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...(authHeaders || {}) },
    body: JSON.stringify({ compositionPlan: plan }),
  });
  if (!resp.ok) {
    const payload = await resp.json().catch(() => null) as { error?: string } | null;
    throw new Error(payload?.error || 'MIDI 下载失败，请稍后重试');
  }

  const blob = await resp.blob();
  if (blob.size === 0) throw new Error('MIDI 文件为空，请重新生成后再试');

  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = idea.fileName || `${idea.title}.mid`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  // 立即释放 URL 在部分浏览器中会中断尚未开始的下载。
  window.setTimeout(() => URL.revokeObjectURL(url), 1_000);
}

async function fetchDrumPreviewKits(styleId: string, bars: number): Promise<DrumPreviewKit[]> {
  const resp = await fetch(`/api/midi-ideas/drum-preview?styleId=${encodeURIComponent(styleId)}&bars=${encodeURIComponent(String(bars))}`);
  if (!resp.ok) throw new Error('Drum preview unavailable');
  const data = await resp.json() as DrumPreviewResponse;
  return Array.isArray(data.kits) ? data.kits : [];
}

function loopTypeLabel(value?: string): string {
  if (value === 'chord_melody') return '和弦旋律';
  if (value === 'mixed_batch') return '自动探索';
  if (value === 'arp_loop') return '琶音 Loop';
  if (value === 'hook_melody') return '旋律 Hook';
  return '-';
}

function historyItemToIdea(item: HistoryItem, index: number): MidiIdea {
  const plan = item.compositionPlan;
  const details = plan.ideaDetails;
  const melodicTrack = plan.tracks.find(track => track.type === 'melody') || plan.tracks[0];
  const contextTrack = plan.tracks.find(track => track.type === 'chords' && track !== melodicTrack);
  const instrumentName = details?.primaryInstrument?.programName
    || melodicTrack?.programName
    || melodicTrack?.instrument?.programName
    || melodicTrack?.instrument?.name
    || 'Instrument';
  const safeInstrumentName = instrumentName.replace(/[^a-z0-9]+/gi, '_').replace(/^_+|_+$/g, '') || 'Instrument';
  return {
    id: ideaIdFromHistoryItem(item, index),
    historyId: item.id,
    isStarred: item.isStarred,
    title: details?.title || melodicTrack?.name || `${item.subStyle} Idea ${index + 1}`,
    description: details?.description || plan.usageGuide?.overallNotes || melodicTrack?.behavior || '',
    type: 'melody',
    key: item.key,
    mode: item.key.toLowerCase().includes('major') ? 'major' : 'minor',
    bpm: item.bpm,
    bars: item.bars,
    loopType: details?.loopType,
    layout: details?.layout || (plan.tracks.some(track => track.type === 'chords') && plan.tracks.length === 1 ? 'integrated' : (plan.tracks.some(track => track.type === 'chords') ? 'melody_with_context' : 'single_line')),
    voicingStyle: details?.voicingStyle,
    instrument: {
      program: details?.primaryInstrument?.program || melodicTrack?.program || melodicTrack?.instrument?.program || 0,
      programName: details?.primaryInstrument?.programName || melodicTrack?.programName || melodicTrack?.instrument?.programName || melodicTrack?.instrument?.name || 'Instrument',
      family: details?.primaryInstrument?.family || melodicTrack?.instrument?.family,
      role: details?.primaryInstrument?.role,
    },
    contextInstrument: contextTrack?.instrument
      ? {
        program: contextTrack.program || contextTrack.instrument?.program || 5,
        programName: contextTrack.programName || contextTrack.instrument?.programName || 'Electric Piano 2 (Rhodes)',
        family: contextTrack.instrument?.family,
      }
      : undefined,
    moodTags: details?.moodTags || [item.subStyle],
    productionNotes: details?.productionNotes,
    dawTips: details?.dawTips,
    vstSuggestions: details?.vstSuggestions,
    instrumentChoice: details?.instrumentChoice,
    chordProgression: plan.chordProgression || [],
    melodyNotes: melodicTrack?.notes || [],
    chordNotes: contextTrack?.notes,
    fileName: `${safeInstrumentName}_${item.key.replace(/\s+/g, '_')}_${item.bpm}bpm.mid`,
  };
}

const MidiIdeas = observer(function MidiIdeas() {
  const [categories, setCategories] = useState<StyleCategoryGroup[]>([]);
  const savedContext = midiIdeasStore.context;
  const [activeCategory, setActiveCategory] = useState<StyleCategory>(savedContext?.style || 'boom-bap');
  const [selectedSubStyle, setSelectedSubStyle] = useState<SubStyle | null>(savedContext?.subStyle || null);
  const [selectedKeyRoot, setSelectedKeyRoot] = useState(savedContext?.keyRoot || 'D');
  const [selectedMode, setSelectedMode] = useState(savedContext?.mode || 'minor');
  const [bpm, setBpm] = useState(savedContext?.bpm || 86);
  const [bars, setBars] = useState(savedContext?.bars || 8);
  const [loopType, setLoopType] = useState<'hook_melody' | 'arp_loop' | 'chord_melody' | 'mixed_batch'>(savedContext?.loopType || 'chord_melody');
  const [creativeIntent, setCreativeIntent] = useState<CreativeIntentValue>(() => toCreativeIntentValue(savedContext?.creativeIntent));
  const [selectedIdeaId, setSelectedIdeaId] = useState<string | null>(savedContext?.selectedIdeaId || null);
  const [generationRequestId, setGenerationRequestId] = useState<string>();
  const [generationError, setGenerationError] = useState<string | null>(null);
  const [midiView, setMidiView] = useState<'overview' | string>('overview');
  const [expandedIdeaSection, setExpandedIdeaSection] = useState<string | null>('production');
  const [drumPreviewLoading, setDrumPreviewLoading] = useState(false);
  const [drumPreviewKits, setDrumPreviewKits] = useState<DrumPreviewKit[]>([]);
  const [selectedDrumPreviewKitId, setSelectedDrumPreviewKitId] = useState<string | null>(null);
  const [drumPreviewError, setDrumPreviewError] = useState<string | null>(null);
  const restoredFromHistoryRef = useRef(false);
  const pendingHistoryPlayerLoadRef = useRef(false);

  const selectedKey = `${selectedKeyRoot} ${selectedMode}`;
  const selectedStyleName = useMemo(() => categories
    .flatMap(category => category.subStyles)
    .find(style => style.id === selectedSubStyle)?.name || selectedSubStyle || undefined, [categories, selectedSubStyle]);
  const ideas = midiIdeasStore.ideas;
  const batchCreativeIntent = midiIdeasStore.context?.creativeIntent;
  const selectedIdea = useMemo(
    () => ideas.find(idea => idea.id === selectedIdeaId) || ideas[0] || null,
    [ideas, selectedIdeaId],
  );
  const activePlan = useMemo(
    () => selectedIdea && selectedSubStyle
      ? ideaToPlan(selectedIdea, activeCategory, selectedSubStyle, undefined, batchCreativeIntent)
      : null,
    [activeCategory, batchCreativeIntent, selectedIdea, selectedSubStyle],
  );
  const activeIdeaNoteColor = useMemo(() => ideaNoteColor(selectedIdea), [selectedIdea]);
  const isSelectedIdeaInPlayer = playerStore.source === 'idea' && playerStore.resultId === selectedIdea?.id;

  useEffect(() => {
    setExpandedIdeaSection('production');
  }, [selectedIdea?.id]);

  useEffect(() => {
    setDrumPreviewKits([]);
    setSelectedDrumPreviewKitId(null);
    setDrumPreviewError(null);
  }, [selectedSubStyle, bars]);

  useEffect(() => {
    if (!selectedSubStyle || !activePlan) return;
    let cancelled = false;
    setDrumPreviewLoading(true);
    setDrumPreviewError(null);
    fetchDrumPreviewKits(selectedSubStyle, activePlan.meta.bars)
      .then(kits => {
        if (cancelled) return;
        setDrumPreviewKits(kits);
      })
      .catch(() => {
        if (!cancelled) setDrumPreviewError('鼓组试听层加载失败');
      })
      .finally(() => {
        if (!cancelled) setDrumPreviewLoading(false);
      });
    return () => { cancelled = true; };
  }, [activePlan?.meta.bars, selectedSubStyle]);

  useEffect(() => {
    fetchStyles().then(data => {
      setCategories(data.categories);
      if (!restoredFromHistoryRef.current && !midiIdeasStore.context && data.categories.length > 0) {
        setActiveCategory(data.categories[0].id);
      }
    }).catch(() => {});
  }, []);

  useEffect(() => {
    const pendingGroup = takeIdeaHistoryGroup();
    const group = pendingGroup?.items || [];
    if (group.length === 0) {
      if (midiIdeasStore.ideas.length > 0 && !midiIdeasStore.context?.subStyle) {
        midiIdeasStore.reset();
        setSelectedIdeaId(null);
      }
      return;
    }
    restoredFromHistoryRef.current = true;
    const first = group[0];
    const keyRoot = first.key.split(/\s+/)[0] || 'D';
    const mode = first.key.toLowerCase().includes('major') ? 'major' : 'minor';
    setActiveCategory(first.style);
    setSelectedSubStyle(first.subStyle);
    setSelectedKeyRoot(keyRoot);
    setSelectedMode(mode);
    setBpm(first.bpm);
    setBars(first.bars);
    const restoredCreativeIntent = first.compositionPlan.creativeIntent;
    setCreativeIntent(toCreativeIntentValue(restoredCreativeIntent));
    const restoredIdeas = group.map(historyItemToIdea);
    const selectedIndex = pendingGroup?.selectedHistoryKey
      ? group.findIndex(item => String(item.id || item.createdAt) === pendingGroup.selectedHistoryKey)
      : -1;
    const selectedId = restoredIdeas[selectedIndex >= 0 ? selectedIndex : 0]?.id || null;
    const restoredMeta = group[0]?.compositionPlan.generationMeta;
    midiIdeasStore.setIdeas(restoredIdeas, undefined, {
      style: first.style,
      subStyle: first.subStyle,
      keyRoot,
      mode,
      bpm: first.bpm,
      bars: first.bars,
      loopType: 'chord_melody',
      creativeIntent: restoredCreativeIntent,
      selectedIdeaId: selectedId,
    }, restoredMeta ? {
      provider: restoredMeta.provider || '',
      model: restoredMeta.model || '',
      tokensUsed: restoredMeta.tokensUsed,
      generationTimeMs: restoredMeta.generationTimeMs || 0,
    } : null);
    pendingHistoryPlayerLoadRef.current = true;
    setSelectedIdeaId(selectedId);
  }, []);

  useEffect(() => {
    setMidiView('overview');
    if (midiIdeasStore.context && midiIdeasStore.context.selectedIdeaId !== selectedIdeaId) {
      midiIdeasStore.setContext({ ...midiIdeasStore.context, selectedIdeaId });
    }
  }, [selectedIdeaId]);

  const handleSubStyleSelect = (subStyleId: SubStyle) => {
    midiIdeasStore.reset();
    setSelectedIdeaId(null);
    setSelectedSubStyle(subStyleId);
    for (const category of categories) {
      const preset = category.subStyles.find(style => style.id === subStyleId);
      if (preset) {
        setActiveCategory(category.id);
        setBpm(preset.bpm.default);
        const [root = 'D', mode = 'minor'] = (preset.keys[0] || 'D minor').split(/\s+/);
        setSelectedKeyRoot(root);
        setSelectedMode(mode === 'major' ? 'major' : 'minor');
        break;
      }
    }
  };

  const handleSelectIdea = (idea: MidiIdea) => {
    setSelectedIdeaId(idea.id);
  };

  const getPlaybackPlan = useCallback(async (idea: MidiIdea, drumKitId = selectedDrumPreviewKitId): Promise<CompositionPlan | null> => {
    if (!selectedSubStyle) return null;
    const plan = ideaToPlan(idea, activeCategory, selectedSubStyle, undefined, batchCreativeIntent);
    if (!drumKitId) return plan;

    let kits = drumPreviewKits;
    if (kits.length === 0) {
      setDrumPreviewLoading(true);
      setDrumPreviewError(null);
      try {
        kits = await fetchDrumPreviewKits(selectedSubStyle, plan.meta.bars);
        setDrumPreviewKits(kits);
      } catch {
        setDrumPreviewError('鼓组试听层加载失败');
        kits = [];
      } finally {
        setDrumPreviewLoading(false);
      }
    }

    const kit = kits.find(item => item.id === drumKitId);
    return kit
      ? { ...plan, tracks: [...plan.tracks, ...kit.tracks] }
      : plan;
  }, [activeCategory, batchCreativeIntent, drumPreviewKits, selectedDrumPreviewKitId, selectedSubStyle]);

  const loadIdeaIntoPlayer = useCallback(async (idea: MidiIdea, plan: CompositionPlan, autoPlay: boolean, startBeat = 0) => {
    await playerStore.load(plan, {
      source: 'idea',
      title: idea.title,
      subtitle: `${idea.instrument.programName} · ${idea.key} · ${idea.bpm} BPM`,
      fileName: idea.fileName,
      resultId: idea.id,
      historyId: idea.historyId,
      isStarred: idea.isStarred,
      autoPlay: false,
    });
    if (startBeat > 0) playerStore.seek(startBeat);
    if (autoPlay) playerStore.play();
  }, []);

  const handlePlayIdea = useCallback(async (idea: MidiIdea) => {
    const plan = await getPlaybackPlan(idea);
    if (!plan) return;
    setSelectedIdeaId(idea.id);
    loadIdeaIntoPlayer(idea, plan, true).catch(() => {});
  }, [getPlaybackPlan, loadIdeaIntoPlayer]);

  useEffect(() => {
    if (!pendingHistoryPlayerLoadRef.current || !selectedIdea) return;
    if (playerStore.source === 'idea' && playerStore.resultId === selectedIdea.id) {
      pendingHistoryPlayerLoadRef.current = false;
      return;
    }

    pendingHistoryPlayerLoadRef.current = false;
    getPlaybackPlan(selectedIdea, null)
      .then(plan => {
        if (!plan) return;
        return loadIdeaIntoPlayer(selectedIdea, plan, false);
      })
      .catch(() => {});
  }, [getPlaybackPlan, loadIdeaIntoPlayer, selectedIdea]);

  const handleDrumPreviewKitToggle = useCallback((kitId: string) => {
    const nextKitId = selectedDrumPreviewKitId === kitId ? null : kitId;
    setSelectedDrumPreviewKitId(nextKitId);

    if (!selectedIdea || playerStore.source !== 'idea' || playerStore.resultId !== selectedIdea.id) return;

    const wasPlaying = playerStore.isPlaying;
    const resumeBeat = playerStore.currentBeat;
    getPlaybackPlan(selectedIdea, nextKitId)
      .then(plan => {
        if (!plan) return;
        return loadIdeaIntoPlayer(selectedIdea, plan, wasPlaying, resumeBeat);
      })
      .catch(() => {});
  }, [getPlaybackPlan, loadIdeaIntoPlayer, selectedDrumPreviewKitId, selectedIdea]);

  useEffect(() => {
    playerStore.setEndedHandler(() => {
      if (playerStore.source !== 'idea') return;
      const currentIndex = ideas.findIndex(idea => idea.id === playerStore.resultId);
      if (currentIndex < 0) return;
      const nextIdea = ideas[currentIndex + 1];
      if (!nextIdea) return;
      void handlePlayIdea(nextIdea);
    });

    return () => playerStore.setEndedHandler(null);
  }, [handlePlayIdea, ideas]);

  const handleGenerate = async () => {
    if (!selectedSubStyle || !aiStore.selectedModelId) return;
    const requestId = createGenerationRequestId();
    setGenerationRequestId(requestId);
    setGenerationError(null);
    midiIdeasStore.setLoading();
    setSelectedIdeaId(null);
    setMidiView('overview');

    try {
      const creativeIntentRequest = toCreativeIntentRequest(creativeIntent);
      const request: MidiIdeaGenerateRequest = {
        style: activeCategory,
        subStyle: selectedSubStyle,
        key: selectedKey,
        bpm,
        bars,
        loopType,
        count: historyStore.beatIdeaGenerationCount,
        modelId: aiStore.selectedModelId,
        ...(creativeIntentRequest ? { creativeIntent: creativeIntentRequest } : {}),
      };
      const resp = await generateMidiIdeas(request, undefined, requestId);
      const selectedId = resp.ideas[0]?.id || null;
      midiIdeasStore.setSuccess(resp, {
        style: activeCategory,
        subStyle: selectedSubStyle,
        keyRoot: selectedKeyRoot,
        mode: selectedMode,
        bpm,
        bars,
        loopType,
        selectedIdeaId: selectedId,
        creativeIntent: resp.creativeIntent || creativeIntentRequest,
      });
      setSelectedIdeaId(selectedId);
      for (const idea of resp.ideas) {
        await historyStore.add(ideaToPlan(idea, activeCategory, selectedSubStyle, resp.meta, resp.creativeIntent || creativeIntentRequest), {
          generationType: 'idea',
          batchId: resp.batchId,
        });
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : '生成失败';
      midiIdeasStore.setError(errorMessage);
      setGenerationError(errorMessage);
    } finally {}
  };

  const handleDownloadIdea = async (idea: MidiIdea, plan: CompositionPlan) => {
    try {
      await downloadIdea(idea, plan);
      message.success('MIDI 已开始下载');
    } catch (error) {
      message.error(error instanceof Error ? error.message : 'MIDI 下载失败，请稍后重试');
    }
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
            loopType={loopType}
            onLoopTypeChange={setLoopType}
          />
          <CreativeIntentPanel value={creativeIntent} onChange={setCreativeIntent} />
          <GenerateButton
            onClick={handleGenerate}
            loading={midiIdeasStore.loading}
            disabled={!selectedSubStyle || !aiStore.selectedModelId}
            label="获取 Beat 灵感"
          />
        </div>
      }
    >
      <main className="midi-ideas-page">
        {midiIdeasStore.loading && (
          <GenerationWorkflow
            mode="ideas"
            requestId={generationRequestId}
            styleName={selectedStyleName}
            musicKey={selectedKey}
            bpm={bpm}
            bars={bars}
          />
        )}

        {!midiIdeasStore.loading && generationError && (
          <ErrorAlert message={generationError} onRetry={() => { void handleGenerate(); }} />
        )}

        {!midiIdeasStore.loading && ideas.length === 0 && !midiIdeasStore.error && !generationError && (
          <div className="midi-ideas-page__idle">
            <img src={logoUrl} alt="Beat Loop" className="midi-ideas-page__logo" />
            <div className="midi-ideas-page__idle-title">选择一种风格，获取旋律灵感</div>
            <div className="midi-ideas-page__idle-sub">AI 会生成多条不同乐器、不同走向的 melody/chord loop，每一条都可以试听和下载</div>
          </div>
        )}

        {!midiIdeasStore.loading && activePlan && selectedIdea && (
          <section className="midi-ideas-workbench">
            <div className="midi-ideas-workbench__top">
              <section className="midi-ideas-detail">
                <div className="midi-ideas-detail__header">
                  <div>
                    <span className="midi-ideas-detail__eyebrow">当前 Beat 灵感</span>
                    <h2>{selectedIdea.title}</h2>
                    <p>{selectedIdea.instrument.programName} · {selectedIdea.key} · {selectedIdea.bpm} BPM · {selectedIdea.bars} 小节</p>
                  </div>
                  <div className="midi-ideas-detail__actions">
                    <Button icon={<Icon icon="mdi:play-circle-outline" />} onClick={() => handlePlayIdea(selectedIdea)}>
                      试听
                    </Button>
                    <Button icon={<Icon icon="mdi:download" />} onClick={() => { void handleDownloadIdea(selectedIdea, activePlan); }}>
                      下载 MIDI
                    </Button>
                  </div>
                </div>

                {(selectedIdea.loopType || selectedIdea.layout || selectedIdea.moodTags.length > 0) && (
                  <div className="midi-ideas-detail__tags">
                    {selectedIdea.loopType && <Tag color="purple">{loopTypeLabel(selectedIdea.loopType)}</Tag>}
                    {selectedIdea.layout && <Tag>{selectedIdea.layout}</Tag>}
                    {selectedIdea.moodTags.map(tag => <Tag key={tag}>{tag}</Tag>)}
                  </div>
                )}

                {/* <p className="midi-ideas-detail__description">
                  {selectedIdea.description || 'Melody/chord idea for DAW production.'}
                </p> */}

                <div className="midi-ideas-detail__notes-accordion">
                  {[
                    {
                      id: 'production',
                      label: '制作备注',
                      icon: 'mdi:record-circle-outline',
                      content: <p>{selectedIdea.productionNotes || '暂无制作备注。'}</p>,
                    },
                    {
                      id: 'instrument',
                      label: '乐器类型选择',
                      icon: 'mdi:music-note-outline',
                      content: <p>{selectedIdea.instrumentChoice || '暂无乐器类型说明。'}</p>,
                    },
                    {
                      id: 'daw',
                      label: 'DAW 使用提示',
                      icon: 'mdi:application-brackets-outline',
                      content: (
                        <ul>
                          {(selectedIdea.dawTips || []).map(item => <li key={item}>{item}</li>)}
                          {(selectedIdea.dawTips || []).length === 0 && <li>暂无 DAW 使用提示。</li>}
                        </ul>
                      ),
                    },
                    {
                      id: 'vst',
                      label: 'VST 建议',
                      icon: 'mdi:hexagon-outline',
                      content: (
                        <ul>
                          {(selectedIdea.vstSuggestions || []).map(item => <li key={item}>{item}</li>)}
                          {(selectedIdea.vstSuggestions || []).length === 0 && <li>暂无 VST 建议。</li>}
                        </ul>
                      ),
                    },
                  ].map(section => {
                    const expanded = expandedIdeaSection === section.id;
                    return (
                      <section
                        key={section.id}
                        className={`midi-ideas-detail__note-section${expanded ? ' is-expanded' : ''}`}
                      >
                        <button
                          type="button"
                          className="midi-ideas-detail__note-toggle"
                          aria-expanded={expanded}
                          onClick={() => setExpandedIdeaSection(expanded ? null : section.id)}
                        >
                          <span>
                            <Icon icon={section.icon} />
                            {section.label}
                          </span>
                          <small>{expanded ? '收起' : '展开'} <Icon icon={expanded ? 'mdi:chevron-up' : 'mdi:chevron-down'} /></small>
                        </button>
                        {expanded && <div className="midi-ideas-detail__note-content">{section.content}</div>}
                      </section>
                    );
                  })}
                </div>
              </section>

              <aside className="midi-ideas-list">
                <div className="midi-ideas-list__header">
                  <span>生成结果</span>
                  <strong>{ideas.length}</strong>
                </div>
                <div className="midi-ideas-list__items">
                  {ideas.map((idea, index) => (
                    <button
                      key={idea.id}
                      type="button"
                      className={`midi-ideas-list__item${selectedIdea.id === idea.id ? ' midi-ideas-list__item--active' : ''}`}
                      onClick={() => handleSelectIdea(idea)}
                    >
                      <span className="midi-ideas-list__index">{index + 1}</span>
                      <span className="midi-ideas-list__body">
                        <strong>{idea.instrument.programName}</strong>
                        <small>{idea.key} · {idea.bpm} BPM · {loopTypeLabel(idea.loopType || loopType)}</small>
                      </span>
                      <span
                        className="midi-ideas-list__play"
                        onClick={(event) => { event.stopPropagation(); handlePlayIdea(idea); }}
                      >
                        <Icon icon="mdi:play" />
                      </span>
                    </button>
                  ))}
                </div>
              </aside>
            </div>

            <section className="midi-ideas-midi">
              <div className="midi-ideas-midi__header">
                <div className="midi-ideas-midi__summary">
                  <strong>MIDI 总览</strong>
                  <span>{midiView === 'overview' ? '全部轨道' : midiView}</span>
                  {drumPreviewError && (
                    <div className="midi-ideas-midi__hint">{drumPreviewError}</div>
                  )}
                  {activePlan.chordProgression.length > 0 && (
                    <div className="midi-ideas-midi__chords" aria-label="和弦走向">
                      {activePlan.chordProgression.map((chord, index) => (
                        <b key={`${chord.chord}-${index}`}>{chord.chord}</b>
                      ))}
                    </div>
                  )}
                </div>
                <div className="midi-ideas-midi__tabs-row">
                  <div className="midi-ideas-midi__tabs">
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
                  <div className="midi-ideas-midi__drum-preview" aria-label="鼓组试听层">
                    {drumPreviewKits.map(kit => (
                      <Tooltip key={kit.id} title={`搭配${kit.label}试听，只影响试听，不会写入或导出 MIDI`}>
                        <button
                          type="button"
                          className={selectedDrumPreviewKitId === kit.id ? 'is-active' : ''}
                          onClick={() => handleDrumPreviewKitToggle(kit.id)}
                        >
                          <Icon icon="game-icons:drum-kit" />
                          <span>{kit.label}</span>
                        </button>
                      </Tooltip>
                    ))}
                    {drumPreviewLoading && (
                      <span className="midi-ideas-midi__drum-loading">
                        <Icon icon="mdi:loading" />
                        加载鼓组
                      </span>
                    )}
                  </div>
                </div>
              </div>
              <PianoRoll
                tracks={activePlan.tracks}
                bars={activePlan.meta.bars}
                bpm={activePlan.meta.bpm}
                noteColor={activeIdeaNoteColor}
                filterTrack={midiView === 'overview' ? undefined : midiView}
                playheadBeat={isSelectedIdeaInPlayer ? playerStore.currentBeat : 0}
                showPlayhead={isSelectedIdeaInPlayer}
                fillHeight
                midiFileName={selectedIdea.fileName}
                compositionPlan={activePlan}
              />
            </section>
          </section>
        )}
      </main>
    </AppLayout>
  );
});

export default MidiIdeas;
