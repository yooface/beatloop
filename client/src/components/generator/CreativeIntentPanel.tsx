import { useState } from 'react';
import { Icon } from '@iconify/react';
import { Modal } from 'antd';
import type {
  CreativeDensity,
  CreativeIntent,
  CreativeMood,
  CreativeSpace,
} from '../../types/composition';
import './CreativeIntentPanel.scss';

export interface CreativeIntentValue extends CreativeIntent {
  moods: CreativeMood[];
  preferredInstruments: string[];
  excludedInstruments: string[];
}

export const EMPTY_CREATIVE_INTENT: CreativeIntentValue = {
  moods: [],
  preferredInstruments: [],
  excludedInstruments: [],
};

/** 将接口中的可选字段转换为面板需要的完整本地状态。 */
export function toCreativeIntentValue(value?: CreativeIntent): CreativeIntentValue {
  return {
    ...EMPTY_CREATIVE_INTENT,
    ...value,
    moods: [...(value?.moods || [])],
    preferredInstruments: [...(value?.preferredInstruments || [])],
    excludedInstruments: [...(value?.excludedInstruments || [])],
  };
}

interface Props {
  value: CreativeIntentValue;
  onChange: (nextValue: CreativeIntentValue) => void;
}

type InstrumentTarget = 'preferred' | 'excluded';

const MAX_MOODS = 3;
const MAX_INSTRUMENTS_PER_LIST = 6;

const MOODS: Array<{ value: CreativeMood; label: string; icon: string }> = [
  { value: 'dark', label: '阴郁', icon: 'mdi:weather-night' },
  { value: 'melancholic', label: '忧郁', icon: 'mdi:weather-rainy' },
  { value: 'luxurious', label: '奢华', icon: 'mdi:diamond-stone' },
  { value: 'aggressive', label: '侵略', icon: 'mdi:lightning-bolt-outline' },
  { value: 'warm', label: '温暖', icon: 'mdi:weather-sunny' },
  { value: 'ethereal', label: '空灵', icon: 'mdi:cloud-outline' },
  { value: 'dreamy', label: '梦幻', icon: 'mdi:weather-night-partly-cloudy' },
  { value: 'gritty', label: '粗粝', icon: 'mdi:grain' },
  { value: 'nostalgic', label: '怀旧', icon: 'mdi:history' },
  { value: 'chill', label: '松弛', icon: 'mdi:sofa-outline' },
  { value: 'tense', label: '紧张', icon: 'mdi:pulse' },
  { value: 'uplifting', label: '明亮', icon: 'mdi:weather-sunset-up' },
];

const MELODY_DENSITY_OPTIONS: Array<{ value: CreativeDensity; label: string }> = [
  { value: 'sparse', label: '稀疏' },
  { value: 'balanced', label: '均衡' },
  { value: 'dense', label: '密集' },
];

const SPACE_OPTIONS: Array<{ value: CreativeSpace; label: string }> = [
  { value: 'open', label: '开阔' },
  { value: 'balanced', label: '均衡' },
  { value: 'tight', label: '紧凑' },
];

const INSTRUMENTS: Array<{ value: string; label: string; icon: string }> = [
  { value: 'Rhodes', label: 'Rhodes', icon: 'mdi:piano' },
  { value: 'Piano', label: '钢琴', icon: 'mdi:piano' },
  { value: 'Guitar', label: '吉他', icon: 'mdi:guitar-electric' },
  { value: 'Bells', label: '钟声', icon: 'mdi:bell-outline' },
  { value: 'Pluck', label: '拨弦', icon: 'mdi:music-note-eighth' },
  { value: 'Pad', label: 'Pad', icon: 'mdi:waveform' },
  { value: 'Strings', label: '弦乐', icon: 'mdi:violin' },
  { value: 'Choir', label: '人声铺底', icon: 'mdi:account-voice' },
  { value: 'Organ', label: '风琴', icon: 'mdi:organ' },
  { value: 'Flute', label: '长笛', icon: 'mdi:flute' },
  { value: 'Synth Lead', label: 'Synth Lead', icon: 'mdi:sine-wave' },
  { value: 'Brass', label: '铜管', icon: 'mdi:trumpet' },
  { value: 'Synth Bass', label: 'Synth Bass', icon: 'mdi:waveform' },
  { value: 'Percussion', label: '打击乐', icon: 'mdi:shaker' },
];

function hasCreativeIntent(value: CreativeIntentValue) {
  return Boolean(
    value.moods.length
    || value.melodyDensity
    || value.space
    || value.preferredInstruments.length
    || value.excludedInstruments.length,
  );
}

export function toCreativeIntentRequest(value: CreativeIntentValue) {
  if (!hasCreativeIntent(value)) return undefined;

  const moods = [...new Set(value.moods)].slice(0, MAX_MOODS);
  const preferredInstruments = [...new Set(value.preferredInstruments)].slice(0, MAX_INSTRUMENTS_PER_LIST);
  const excludedInstruments = [...new Set(value.excludedInstruments)]
    .filter(instrument => !preferredInstruments.includes(instrument))
    .slice(0, MAX_INSTRUMENTS_PER_LIST);

  return {
    ...(moods.length ? { moods } : {}),
    ...(value.melodyDensity ? { melodyDensity: value.melodyDensity } : {}),
    ...(value.space ? { space: value.space } : {}),
    ...(preferredInstruments.length ? { preferredInstruments } : {}),
    ...(excludedInstruments.length ? { excludedInstruments } : {}),
  };
}

function summaryText(value: CreativeIntentValue) {
  const mood = MOODS.find(option => option.value === value.moods[0])?.label;
  const firstInstrument = value.preferredInstruments[0];
  const summary = [mood, firstInstrument].filter(Boolean);

  if (summary.length === 0) return '沿用风格默认';
  return summary.join(' · ');
}

export default function CreativeIntentPanel({ value, onChange }: Props) {
  const [isOpen, setIsOpen] = useState(false);
  const [draft, setDraft] = useState<CreativeIntentValue>(() => toCreativeIntentValue(value));
  const [instrumentTarget, setInstrumentTarget] = useState<InstrumentTarget>('preferred');

  const update = (patch: Partial<CreativeIntentValue>) => {
    setDraft(current => ({ ...current, ...patch }));
  };

  const toggleMood = (mood: CreativeMood) => {
    if (!draft.moods.includes(mood) && draft.moods.length >= MAX_MOODS) return;
    const moods = draft.moods.includes(mood)
      ? draft.moods.filter(item => item !== mood)
      : [...draft.moods, mood];
    update({ moods });
  };

  const toggleInstrument = (instrument: string) => {
    const activeKey = instrumentTarget === 'preferred' ? 'preferredInstruments' : 'excludedInstruments';
    const otherKey = instrumentTarget === 'preferred' ? 'excludedInstruments' : 'preferredInstruments';
    const activeInstruments = draft[activeKey];
    if (!activeInstruments.includes(instrument) && activeInstruments.length >= MAX_INSTRUMENTS_PER_LIST) return;
    const nextActive = activeInstruments.includes(instrument)
      ? activeInstruments.filter(item => item !== instrument)
      : [...activeInstruments, instrument];

    update({
      [activeKey]: nextActive,
      [otherKey]: draft[otherKey].filter(item => item !== instrument),
    });
  };

  const openModal = () => {
    setDraft(toCreativeIntentValue(value));
    setInstrumentTarget('preferred');
    setIsOpen(true);
  };

  const applyDraft = () => {
    onChange(draft);
    setIsOpen(false);
  };

  return (
    <>
      <button
        type="button"
        className="creative-intent-trigger"
        onClick={openModal}
        aria-haspopup="dialog"
      >
        <span className="creative-intent__header-icon"><Icon icon="mdi:lightbulb-on-outline" /></span>
        <span className="creative-intent__header-copy">
          <strong>创作意图</strong>
          <small>{summaryText(value)}</small>
        </span>
        <Icon className="creative-intent__chevron" icon="mdi:chevron-right" />
      </button>
      <Modal
        open={isOpen}
        onCancel={() => setIsOpen(false)}
        onOk={applyDraft}
        okText="应用到本次生成"
        cancelText="取消"
        width={920}
        className="creative-intent-modal"
        rootClassName="creative-intent-modal-root"
        title={null}
        destroyOnClose={false}
      >
        <section className="creative-intent creative-intent--modal" aria-label="创作意图">
          <div className="creative-intent__modal-heading">
            <span className="creative-intent__header-icon"><Icon icon="mdi:lightbulb-on-outline" /></span>
            <div><h2>创作意图</h2><p>为本次 Beat 指定氛围、律动和配器方向；未选择的项沿用当前风格。</p></div>
          </div>
          {isOpen && (
        <div className="creative-intent__content">
          <p className="creative-intent__intro">为这次 Beat 指定氛围、重心与配器；未选择的项将沿用当前风格。</p>

          <div className="creative-intent__section">
            <div className="creative-intent__section-heading">
              <span><Icon icon="mdi:palette-outline" /> 情绪</span>
              {draft.moods.length > 0 && (
                <button type="button" className="creative-intent__auto" onClick={() => update({ moods: [] })}>自动</button>
              )}
            </div>
            <div className="creative-intent__mood-grid">
              {MOODS.map(option => {
                const selected = draft.moods.includes(option.value);
                const isLimitReached = !selected && draft.moods.length >= MAX_MOODS;
                return (
                  <button
                    type="button"
                    key={option.value}
                    className={`creative-intent__mood${selected ? ' is-selected' : ''}`}
                    onClick={() => toggleMood(option.value)}
                    aria-pressed={selected}
                    disabled={isLimitReached}
                    title={isLimitReached ? `最多选择 ${MAX_MOODS} 种情绪` : undefined}
                  >
                    <Icon icon={option.icon} />
                    <span>{option.label}</span>
                  </button>
                );
              })}
            </div>
            {draft.moods.length >= MAX_MOODS && (
              <p className="creative-intent__limit-hint">已选满 {MAX_MOODS} 种情绪，取消后可继续选择。</p>
            )}
          </div>

          <div className="creative-intent__section creative-intent__section--controls">
            <OptionGroup
              label="旋律密度"
              icon="mdi:music-note-eighth"
              value={draft.melodyDensity}
              options={MELODY_DENSITY_OPTIONS}
              onChange={melodyDensity => update({ melodyDensity })}
            />
            <OptionGroup
              label="留白程度"
              icon="mdi:arrow-expand-horizontal"
              value={draft.space}
              options={SPACE_OPTIONS}
              onChange={space => update({ space })}
            />
          </div>

          <div className="creative-intent__section">
            <div className="creative-intent__section-heading creative-intent__section-heading--instruments">
              <span><Icon icon="mdi:music-box-multiple-outline" /> 乐器取向</span>
              <small>同一乐器不能同时优先和排除</small>
            </div>
            <div className="creative-intent__instrument-mode" role="group" aria-label="乐器取向模式">
              <button
                type="button"
                className={instrumentTarget === 'preferred' ? 'is-selected' : ''}
                onClick={() => setInstrumentTarget('preferred')}
                aria-pressed={instrumentTarget === 'preferred'}
              >
                <Icon icon="mdi:heart-outline" /> 优先 {draft.preferredInstruments.length > 0 && <b>{draft.preferredInstruments.length}</b>}
              </button>
              <button
                type="button"
                className={instrumentTarget === 'excluded' ? 'is-selected is-excluded' : ''}
                onClick={() => setInstrumentTarget('excluded')}
                aria-pressed={instrumentTarget === 'excluded'}
              >
                <Icon icon="mdi:minus-circle-outline" /> 不使用 {draft.excludedInstruments.length > 0 && <b>{draft.excludedInstruments.length}</b>}
              </button>
            </div>
            <div className="creative-intent__instrument-grid">
              {INSTRUMENTS.map(instrument => {
                const selected = draft[instrumentTarget === 'preferred' ? 'preferredInstruments' : 'excludedInstruments'].includes(instrument.value);
                const assignedElsewhere = draft[instrumentTarget === 'preferred' ? 'excludedInstruments' : 'preferredInstruments'].includes(instrument.value);
                const targetLabel = instrumentTarget === 'preferred' ? '优先使用' : '不使用';
                const activeInstrumentCount = draft[instrumentTarget === 'preferred' ? 'preferredInstruments' : 'excludedInstruments'].length;
                const isLimitReached = !selected && activeInstrumentCount >= MAX_INSTRUMENTS_PER_LIST;
                return (
                  <button
                    type="button"
                    key={instrument.value}
                    className={`creative-intent__instrument${selected ? ' is-selected' : ''}${assignedElsewhere ? ' is-assigned-elsewhere' : ''}`}
                    onClick={() => toggleInstrument(instrument.value)}
                    aria-pressed={selected}
                    disabled={isLimitReached}
                    title={isLimitReached ? `最多选择 ${MAX_INSTRUMENTS_PER_LIST} 种乐器` : (assignedElsewhere ? `当前已设为${instrumentTarget === 'preferred' ? '不使用' : '优先使用'}，点击移至${targetLabel}` : `${targetLabel}${instrument.label}`)}
                  >
                    <Icon icon={instrument.icon} />
                    <span>{instrument.label}</span>
                  </button>
                );
              })}
            </div>
            {draft[instrumentTarget === 'preferred' ? 'preferredInstruments' : 'excludedInstruments'].length >= MAX_INSTRUMENTS_PER_LIST && (
              <p className="creative-intent__limit-hint">已选满 {MAX_INSTRUMENTS_PER_LIST} 种乐器，取消后可继续选择。</p>
            )}
          </div>

          {hasCreativeIntent(draft) && (
            <button type="button" className="creative-intent__reset" onClick={() => setDraft(toCreativeIntentValue())}>
              <Icon icon="mdi:refresh" /> 清除创作意图
            </button>
          )}
        </div>
      )}
        </section>
      </Modal>
    </>
  );
}

interface OptionGroupProps<T extends string> {
  label: string;
  icon: string;
  value?: T;
  options: Array<{ value: T; label: string; icon?: string }>;
  onChange: (value?: T) => void;
}

function OptionGroup<T extends string>({ label, icon, value, options, onChange }: OptionGroupProps<T>) {
  return (
    <div className="creative-intent__option-group">
      <div className="creative-intent__section-heading">
        <span><Icon icon={icon} /> {label}</span>
        {value && <button type="button" className="creative-intent__auto" onClick={() => onChange(undefined)}>自动</button>}
      </div>
      <div className="creative-intent__segmented" role="group" aria-label={label}>
        {options.map(option => {
          const selected = value === option.value;
          return (
            <button
              type="button"
              key={option.value}
              className={selected ? 'is-selected' : ''}
              onClick={() => onChange(selected ? undefined : option.value)}
              aria-pressed={selected}
            >
              {option.icon && <Icon icon={option.icon} />}
              {option.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
