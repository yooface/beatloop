import { useEffect, useMemo, useState } from 'react';
import { Icon } from '@iconify/react';
import { fetchGenerationProgress, type GenerationProgress } from '../../services/api-client';
import './GenerationWorkflow.scss';

interface Props {
  mode?: 'beat' | 'ideas';
  styleName?: string;
  musicKey?: string;
  bpm?: number;
  bars?: number;
  requestId?: string;
}

const beatSteps = ['载入风格、参考 MIDI 与鼓组', '确定和弦、段落与配器', '写入旋律、Bass 与节奏', '整理音符并编译 MIDI'];
const ideaSteps = ['载入风格与旋律参考', '确定和弦、音色与律动方向', '生成主旋律与变化段落', '整理多个 Loop 并准备试听'];

const beatWritingNotes = ['写入旋律、Bass 与节奏', '扩展主旋律与段落变化', '检查音域、密度与重复动机', '调整轨道之间的呼应与留白'];
const ideaWritingNotes = ['生成主旋律与变化段落', '扩展多个 Loop 的旋律走向', '检查音域、重复与落点差异', '调整段落衔接与试听变化'];

function hashText(value: string) {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function formatTime(seconds: number) {
  const minutes = Math.floor(seconds / 60);
  const rest = seconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(rest).padStart(2, '0')}`;
}

export default function GenerationWorkflow({
  mode = 'beat',
  styleName,
  musicKey,
  bpm,
  bars,
  requestId,
}: Props) {
  const [elapsed, setElapsed] = useState(0);
  const [serverProgress, setServerProgress] = useState<GenerationProgress | null>(null);

  const timing = useMemo(() => {
    const seed = hashText(requestId || `${mode}-${Date.now()}`);
    const directionAt = 14 + (seed % 9);
    const writingAt = directionAt + 38 + ((seed >>> 5) % 22);
    const rotateEvery = 24 + ((seed >>> 11) % 15);
    return { directionAt, writingAt, rotateEvery };
  }, [mode, requestId]);

  useEffect(() => {
    const startedAt = Date.now();
    const timer = window.setInterval(() => setElapsed(Math.floor((Date.now() - startedAt) / 1000)), 250);
    return () => window.clearInterval(timer);
  }, [mode, requestId]);

  useEffect(() => {
    setServerProgress(null);
    if (!requestId) return;

    let disposed = false;
    const refresh = () => {
      fetchGenerationProgress(requestId)
        .then(progress => { if (!disposed) setServerProgress(progress); })
        .catch(() => {});
    };

    refresh();
    const timer = window.setInterval(refresh, 1400);
    return () => {
      disposed = true;
      window.clearInterval(timer);
    };
  }, [requestId]);

  const isActualWrapUp = serverProgress?.phase === 'validating' || serverProgress?.phase === 'compiling';
  const activeStep = isActualWrapUp
    ? 3
    : serverProgress?.phase === 'preparing'
      ? 0
      : elapsed < timing.directionAt
        ? 0
        : elapsed < timing.writingAt
          ? 1
          : 2;
  const writingNotes = mode === 'ideas' ? ideaWritingNotes : beatWritingNotes;
  const writingNoteIndex = Math.floor(Math.max(0, elapsed - timing.writingAt) / timing.rotateEvery) % writingNotes.length;
  const steps = [...(mode === 'ideas' ? ideaSteps : beatSteps)];
  steps[2] = writingNotes[writingNoteIndex];
  if (activeStep === 3 && serverProgress?.message) steps[3] = serverProgress.message;

  const actualWrapUpAt = isActualWrapUp && serverProgress
    ? Math.max(0, Math.floor((serverProgress.updatedAt - serverProgress.startedAt) / 1000))
    : null;
  const stepTimes = [0, timing.directionAt, timing.writingAt, actualWrapUpAt];
  const context = [styleName, musicKey, bpm ? `${bpm} BPM` : '', bars ? `${bars} 小节` : ''].filter(Boolean).join(' · ');

  return (
    <section className="generation-workflow" aria-live="polite" aria-label="生成进度">
      <header className="generation-workflow__heading">
        <span>BEAT SESSION&nbsp;&nbsp;/&nbsp;&nbsp;IN PROGRESS</span>
        <h2>{mode === 'ideas' ? '正在写入旋律与律动' : '正在搭建这次 Beat'}</h2>
        {context && <p>{context}</p>}
      </header>

      <ol className="generation-workflow__activity">
        {steps.map((label, index) => {
          const state = index < activeStep ? 'done' : index === activeStep ? 'active' : 'pending';
          const stepTime = stepTimes[index];
          return (
            <li key={label} className={`generation-workflow__activity-row generation-workflow__activity-row--${state}`}>
              <time>{stepTime === null || index > activeStep ? '--:--' : formatTime(stepTime)}</time>
              <span className="generation-workflow__activity-copy">
                {state === 'active' && <Icon className="generation-workflow__live" icon="mdi:circle" />}
                <strong>{label}</strong>
              </span>
              {state === 'active' && <Icon className="generation-workflow__wave" icon="mdi:waveform" />}
            </li>
          );
        })}
      </ol>
    </section>
  );
}
