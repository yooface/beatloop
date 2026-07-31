import { useState, useRef, useCallback } from 'react';
import { observer } from 'mobx-react-lite';
import { useNavigate } from 'react-router-dom';
import { Icon } from '@iconify/react';
import { message, Slider } from 'antd';
import { generationStore, historyStore, playerStore } from '../../stores';
import type { HistoryItem } from '../../stores/history.store';
import { setIdeaHistoryGroup } from '../../services/midi-ideas-bridge';
import { setPreviewPlan } from '../../services/preview-bridge';
import './BottomPlayer.scss';

function formatTime(beat: number, bpm: number) {
  if (beat < 0 || bpm <= 0) return '0:00';
  const totalSec = (beat / bpm) * 60;
  const min = Math.floor(totalSec / 60);
  const sec = Math.floor(totalSec % 60);
  return `${min}:${sec.toString().padStart(2, '0')}`;
}

function volumeIcon(vol: number) {
  if (vol <= 0) return 'mdi:volume-off';
  if (vol < 0.33) return 'mdi:volume-low';
  if (vol < 0.66) return 'mdi:volume-medium';
  return 'mdi:volume-high';
}

function buildFileName() {
  const plan = playerStore.currentPlan;
  if (!plan) return 'beat-loop.mid';
  if (playerStore.fileName) return playerStore.fileName;
  const style = plan.meta.subStyle || plan.meta.style || 'beat';
  const key = plan.meta.key.replace(/\s+/g, '_');
  return `${style}_${key}_${plan.meta.bpm}bpm.mid`;
}

function originalIdeaOrder(a: HistoryItem, b: HistoryItem) {
  if (typeof a.id === 'number' && typeof b.id === 'number') return a.id - b.id;
  const timeCompare = a.createdAt.localeCompare(b.createdAt);
  if (timeCompare !== 0) return timeCompare;
  return String(a.id || '').localeCompare(String(b.id || ''));
}

function ideaIdentity(plan: any) {
  return plan?.ideaDetails?.id || [
    plan?.ideaDetails?.title,
    plan?.meta?.subStyle,
    plan?.meta?.key,
    plan?.meta?.bpm,
  ].filter(Boolean).join('|');
}

function findCurrentHistoryItem(): HistoryItem | undefined {
  if (playerStore.historyId) return historyStore.items.find(i => i.id === playerStore.historyId);
  const plan = playerStore.currentPlan as any;
  if (!plan) return undefined;
  const currentIdentity = ideaIdentity(plan);
  if (!currentIdentity) return undefined;
  return historyStore.items.find(item => ideaIdentity(item.compositionPlan as any) === currentIdentity);
}

async function downloadCurrentPlan() {
  const plan = playerStore.currentPlan;
  if (!plan) return;
  const fileName = buildFileName();

  const resp = await fetch('/api/generate/download-from-json', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ compositionPlan: plan }),
  });
  if (!resp.ok) {
    const payload = await resp.json().catch(() => null);
    throw new Error(payload?.error || 'MIDI 下载失败，请稍后重试');
  }
  const blob = await resp.blob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const BottomPlayer = observer(function BottomPlayer() {
  const navigate = useNavigate();
  const hasPlan = Boolean(playerStore.currentPlan);
  const canOpenDetails = hasPlan && (playerStore.source === 'idea' || !historyStore.hideCompleteBeatMode);
  const currentHistoryItem = findCurrentHistoryItem();
  const canStar = Boolean(currentHistoryItem);
  const isStarred = Boolean(currentHistoryItem?.isStarred || playerStore.isStarred);
  const statusLabel = playerStore.isLoading ? '加载中' : playerStore.error || playerStore.subtitle || '暂无播放内容';

  // 音量气泡状态（JS 控制，避免 CSS hover 间隙问题）
  const [volumeOpen, setVolumeOpen] = useState(false);
  const volumeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const handleVolumeEnter = useCallback(() => {
    if (volumeTimerRef.current) { clearTimeout(volumeTimerRef.current); volumeTimerRef.current = null; }
    setVolumeOpen(true);
  }, []);

  const handleVolumeLeave = useCallback(() => {
    volumeTimerRef.current = setTimeout(() => setVolumeOpen(false), 250);
  }, []);

  const handleDetails = () => {
    if (!playerStore.currentPlan) return;
    if (historyStore.hideCompleteBeatMode && playerStore.source !== 'idea') return;
    if (playerStore.source === 'idea') {
      if (playerStore.historyId) {
        const selectedItem = historyStore.items.find(item => item.id === playerStore.historyId);
        if (selectedItem) {
          const groupItems = historyStore.items
            .filter(item => item.generationType === 'idea' && (
              selectedItem.batchId
                ? item.batchId === selectedItem.batchId
                : item.id === selectedItem.id || item.createdAt === selectedItem.createdAt
            ))
            .sort(originalIdeaOrder);
          setIdeaHistoryGroup(groupItems.length ? groupItems : [selectedItem], selectedItem);
        }
      }
      navigate('/');
      return;
    }
    generationStore.reset();
    setPreviewPlan(playerStore.currentPlan);
    navigate('/beat');
  };

  const handleToggleStar = async () => {
    const item = findCurrentHistoryItem();
    if (!item) return;
    try {
      await historyStore.toggleStar(item);
      playerStore.isStarred = !item.isStarred;
    } catch {
      // 失败时 historyStore 已回滚，无需额外处理
    }
  };

  const handleDownload = async () => {
    try {
      await downloadCurrentPlan();
      message.success('MIDI 已开始下载');
    } catch (error) {
      message.error(error instanceof Error ? error.message : 'MIDI 下载失败，请稍后重试');
    }
  };

  return (
    <footer className={`bottom-player${hasPlan ? ' bottom-player--active' : ''}${playerStore.isPlaying ? ' bottom-player--playing' : ''}`}>
      <div
        className={`bottom-player__now${canOpenDetails ? ' bottom-player__now--clickable' : ''}`}
        onClick={handleDetails}
        title={canOpenDetails ? '查看详情' : undefined}
        role={canOpenDetails ? 'button' : undefined}
      >
        <div className="bottom-player__art">
          <span className="bottom-player__wave" aria-hidden="true">
            <span />
            <span />
            <span />
            <span />
            <span />
            <span />
            <span />
          </span>
        </div>
        <div className="bottom-player__meta">
          <div className="bottom-player__title">{hasPlan ? playerStore.title : 'Beat Loop Player'}</div>
          <div className="bottom-player__subtitle">{statusLabel}</div>
        </div>
      </div>

      <div className="bottom-player__center">
        <div className="bottom-player__controls">
          <button
            type="button"
            className={`bottom-player__icon-btn${playerStore.loop ? ' bottom-player__icon-btn--active' : ''}`}
            onClick={() => playerStore.setLoop(!playerStore.loop)}
            disabled={!hasPlan}
            title={playerStore.loop ? '关闭循环' : '循环播放'}
            aria-label={playerStore.loop ? '关闭循环' : '循环播放'}
          >
            <Icon icon="mdi:repeat" />
          </button>
          <button
            type="button"
            className="bottom-player__play-btn"
            onClick={() => playerStore.toggle()}
            disabled={!hasPlan || playerStore.isLoading}
            title={playerStore.isPlaying ? '暂停' : '播放'}
            aria-label={playerStore.isPlaying ? '暂停' : '播放'}
          >
            <Icon icon={playerStore.isLoading ? 'mdi:loading' : playerStore.isPlaying ? 'mdi:pause' : 'mdi:play'} />
          </button>
          <button
            type="button"
            className="bottom-player__icon-btn"
            onClick={() => playerStore.stop()}
            disabled={!hasPlan}
            title="停止"
            aria-label="停止"
          >
            <Icon icon="mdi:stop" />
          </button>
        </div>

        <div className="bottom-player__timeline">
          <span>{formatTime(playerStore.currentBeat, playerStore.bpm)}</span>
          <Slider
            className="bottom-player__slider"
            min={0}
            max={playerStore.totalBeats || 1}
            step={0.25}
            value={Math.min(playerStore.currentBeat, playerStore.totalBeats || 1)}
            onChange={value => playerStore.seek(value)}
            disabled={!hasPlan}
            tooltip={{ formatter: value => formatTime(value ?? 0, playerStore.bpm) }}
          />
          <span>{formatTime(playerStore.totalBeats, playerStore.bpm)}</span>
        </div>
      </div>

      <div className="bottom-player__actions">
        {canStar && (
          <button
            type="button"
            className={`bottom-player__tool-btn bottom-player__tool-btn--icon-only${isStarred ? ' bottom-player__tool-btn--star' : ''}`}
            onClick={handleToggleStar}
            title={isStarred ? '取消星标' : '标为星标'}
            aria-label={isStarred ? '取消星标' : '标为星标'}
          >
            <Icon icon={isStarred ? 'mdi:star' : 'mdi:star-outline'} />
          </button>
        )}
        <div
          className={`bottom-player__volume${volumeOpen ? ' bottom-player__volume--open' : ''}`}
          onMouseEnter={handleVolumeEnter}
          onMouseLeave={handleVolumeLeave}
        >
          <button
            type="button"
            className="bottom-player__volume-btn"
            title={`音量 ${Math.round(playerStore.volume * 100)}%`}
            aria-label={`音量 ${Math.round(playerStore.volume * 100)}%`}
          >
            <Icon icon={volumeIcon(playerStore.volume)} />
          </button>
          <div className="bottom-player__volume-popover">
            <div className="bottom-player__volume-popover-inner">
              <Slider
                vertical
                className="bottom-player__volume-slider"
                min={0}
                max={1}
                step={0.01}
                value={playerStore.volume}
                onChange={value => playerStore.setVolume(value ?? 0.78)}
                tooltip={{ formatter: value => `${Math.round((value ?? 0.78) * 100)}` }}
              />
            </div>
          </div>
        </div>
        <button
          type="button"
          className="bottom-player__tool-btn bottom-player__tool-btn--icon-only"
          onClick={() => { void handleDownload(); }}
          disabled={!hasPlan}
          title="下载 MIDI"
          aria-label="下载 MIDI"
        >
          <Icon icon="mdi:download" />
        </button>
      </div>
    </footer>
  );
});

export default BottomPlayer;
