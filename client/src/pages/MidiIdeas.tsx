import { useEffect, useMemo, useState } from 'react';
import { Alert, Button, InputNumber, Select, Tag } from 'antd';
import { Icon } from '@iconify/react';
import AppLayout from '../components/layout/AppLayout';
import StyleSelector from '../components/generator/StyleSelector';
import ModelSelector from '../components/generator/ModelSelector';
import ParameterPanel from '../components/generator/ParameterPanel';
import PreviewPlayer from '../components/results/PreviewPlayer';
import TrackList from '../components/results/TrackList';
import LoadingSpinner from '../components/common/LoadingSpinner';
import { usePreview } from '../hooks/usePreview';
import { aiStore, historyStore, userStore } from '../stores';
import { fetchStyles, generateMidiIdeas } from '../services/api-client';
import type {
  CompositionPlan,
  CompositionTrack,
  MidiIdea,
  StyleCategory,
  StyleCategoryGroup,
  SubStyle,
} from '../types/composition';
import './MidiIdeas.scss';

function ideaToPlan(idea: MidiIdea, style: string, subStyle: string): CompositionPlan {
  const tracks: CompositionTrack[] = [];

  if (idea.chordNotes && idea.chordNotes.length > 0) {
    tracks.push({
      name: 'Chord Context',
      type: 'chords',
      kind: 'melodic',
      instrument: { name: 'Electric Piano 1', program: 4, programName: 'Electric Piano 1' },
      role: 'chords',
      importance: 'support',
      density: 'sparse',
      behavior: 'Optional chord context for this melody idea.',
      midiChannel: 0,
      program: 4,
      programName: 'Electric Piano 1',
      notes: idea.chordNotes,
    });
  }

  tracks.push({
    name: `${idea.instrument.programName} - ${idea.title}`,
    type: 'melody',
    kind: 'melodic',
    instrument: {
      name: idea.instrument.programName,
      program: idea.instrument.program,
      programName: idea.instrument.programName,
    },
    role: 'lead',
    importance: 'primary',
    density: idea.melodyNotes.length / Math.max(1, idea.bars) <= 4 ? 'sparse' : 'medium',
    behavior: idea.description || 'Standalone melody/chord MIDI idea.',
    midiChannel: 1,
    program: idea.instrument.program,
    programName: idea.instrument.programName,
    notes: idea.melodyNotes,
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
    usageGuide: {
      perTrack: [],
      overallNotes: idea.description,
    },
  };
}

function downloadIdea(idea: MidiIdea) {
  if (!idea.midiDataBase64) return;
  const binary = atob(idea.midiDataBase64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  const url = URL.createObjectURL(new Blob([bytes], { type: 'audio/midi' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = idea.fileName || `${idea.title}.mid`;
  link.click();
  URL.revokeObjectURL(url);
}

export default function MidiIdeas() {
  const [categories, setCategories] = useState<StyleCategoryGroup[]>([]);
  const [activeCategory, setActiveCategory] = useState<StyleCategory>('boom-bap');
  const [selectedSubStyle, setSelectedSubStyle] = useState<SubStyle | null>(null);
  const [selectedKeyRoot, setSelectedKeyRoot] = useState('D');
  const [selectedMode, setSelectedMode] = useState('minor');
  const [bpm, setBpm] = useState(86);
  const [bars, setBars] = useState(4);
  const [count, setCount] = useState(8);
  const [ideas, setIdeas] = useState<MidiIdea[]>([]);
  const [selectedIdeaId, setSelectedIdeaId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const preview = usePreview();

  const selectedKey = `${selectedKeyRoot} ${selectedMode}`;
  const selectedIdea = useMemo(
    () => ideas.find(idea => idea.id === selectedIdeaId) || ideas[0] || null,
    [ideas, selectedIdeaId],
  );
  const activePlan = selectedIdea && selectedSubStyle
    ? ideaToPlan(selectedIdea, activeCategory, selectedSubStyle)
    : null;

  useEffect(() => {
    fetchStyles().then(data => {
      setCategories(data.categories);
      if (data.categories.length > 0) {
        setActiveCategory(data.categories[0].id);
        const first = data.categories[0].subStyles[0];
        if (first) {
          setSelectedSubStyle(first.id);
          setBpm(first.bpm.default);
          const [root = 'D', mode = 'minor'] = (first.keys[0] || 'D minor').split(/\s+/);
          setSelectedKeyRoot(root);
          setSelectedMode(mode === 'major' ? 'major' : 'minor');
        }
      }
    }).catch(() => {});
  }, []);

  useEffect(() => {
    if (activePlan) preview.load(activePlan);
  }, [selectedIdeaId, ideas]);

  const handleSubStyleSelect = (subStyleId: SubStyle) => {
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

  const handleGenerate = async () => {
    if (!selectedSubStyle || !aiStore.selectedModelId) return;
    setLoading(true);
    setError(null);
    setIdeas([]);
    setSelectedIdeaId(null);

    try {
      const resp = await generateMidiIdeas({
        style: activeCategory,
        subStyle: selectedSubStyle,
        key: selectedKey,
        bpm,
        bars,
        count,
        modelId: aiStore.selectedModelId,
      }, userStore.authHeaders);
      setIdeas(resp.ideas);
      setSelectedIdeaId(resp.ideas[0]?.id || null);
      if (userStore.isLoggedIn) {
        historyStore.fetch().catch(() => {});
      } else {
        for (const idea of resp.ideas) {
          await historyStore.add(ideaToPlan(idea, activeCategory, selectedSubStyle));
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : '生成失败');
    } finally {
      setLoading(false);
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
        <div className="sidebar-content midi-ideas-controls">
          <ModelSelector />
          <ParameterPanel
            keyRoot={selectedKeyRoot}
            mode={selectedMode}
            onKeyChange={(keyRoot, mode) => { setSelectedKeyRoot(keyRoot); setSelectedMode(mode); }}
            bpm={bpm}
            bars={bars}
            onBpmChange={setBpm}
            onBarsChange={setBars}
          />
          <div className="midi-ideas-controls__field">
            <label>生成数量</label>
            <InputNumber min={4} max={12} value={count} onChange={value => setCount(Number(value || 8))} />
          </div>
          <Button
            type="primary"
            icon={<Icon icon="mdi:creation-outline" />}
            loading={loading}
            disabled={!selectedSubStyle || !aiStore.selectedModelId}
            onClick={handleGenerate}
            block
          >
            生成 MIDI Ideas
          </Button>
        </div>
      }
    >
      <main className="midi-ideas-page">
        <div className="midi-ideas-page__header">
          <div>
            <h1>MIDI Ideas</h1>
            <p>一次生成多条 melody/chord 灵感，每条都可以单独试听和下载。</p>
          </div>
          <Select
            className="midi-ideas-page__sort"
            value="score"
            options={[{ value: 'score', label: '按评分排序' }]}
            disabled
          />
        </div>

        {error && <Alert type="error" showIcon message={error} />}

        {loading && (
          <LoadingSpinner
            message="AI 正在生成 MIDI Ideas..."
            subMessage="只生成 melody/chord 核心灵感，不生成完整 beat"
          />
        )}

        {!loading && ideas.length === 0 && !error && (
          <section className="midi-ideas-page__empty">
            <Icon icon="mdi:music-note-plus" />
            <h2>选择风格后生成多条旋律灵感</h2>
            <p>这里会返回一组不同调式、不同乐器、不同旋律走向的 MIDI loop idea。</p>
          </section>
        )}

        {!loading && activePlan && selectedIdea && (
          <section className="midi-ideas-page__preview">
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
          </section>
        )}

        {!loading && ideas.length > 0 && (
          <section className="midi-ideas-grid">
            {ideas.map(idea => (
              <article
                key={idea.id}
                className={`midi-idea-card${selectedIdea?.id === idea.id ? ' midi-idea-card--active' : ''}`}
                onClick={() => setSelectedIdeaId(idea.id)}
              >
                <div className="midi-idea-card__top">
                  <div>
                    <h3>{idea.title}</h3>
                    <p>{idea.instrument.programName} · {idea.key} · {idea.bpm} BPM · {idea.bars} bars</p>
                  </div>
                  <span className="midi-idea-card__score">{idea.score ?? 0}</span>
                </div>
                <div className="midi-idea-card__tags">
                  {idea.moodTags.map(tag => <Tag key={tag}>{tag}</Tag>)}
                </div>
                <p className="midi-idea-card__desc">{idea.description || 'Melody/chord idea for DAW production.'}</p>
                <div className="midi-idea-card__actions">
                  <Button size="small" icon={<Icon icon="mdi:play-circle-outline" />} onClick={(event) => { event.stopPropagation(); setSelectedIdeaId(idea.id); }}>
                    试听
                  </Button>
                  <Button size="small" icon={<Icon icon="mdi:download" />} onClick={(event) => { event.stopPropagation(); downloadIdea(idea); }}>
                    下载 MIDI
                  </Button>
                </div>
              </article>
            ))}
          </section>
        )}
      </main>
    </AppLayout>
  );
}
