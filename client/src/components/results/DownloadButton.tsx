import { useState } from 'react';
import { message } from 'antd';
import type { CompositionPlan, GenerationMeta } from '../../types/composition';
import { getDownloadUrl } from '../../services/api-client';
import { userStore } from '../../stores';
import './DownloadButton.scss';

interface Props {
  id?: string;
  fileName?: string;
  meta?: GenerationMeta;
  compositionPlan?: CompositionPlan;
}

function buildFileName(plan: CompositionPlan) {
  const style = plan.meta.subStyle || plan.meta.style || 'beat';
  const key = plan.meta.key.replace(/\s+/g, '_');
  return `${style}_${key}_${plan.meta.bpm}bpm.mid`;
}

function countNotes(plan: CompositionPlan) {
  return plan.tracks.reduce((total, track) => total + track.notes.length, 0);
}

export default function DownloadButton({ id, fileName, meta, compositionPlan }: Props) {
  const [downloading, setDownloading] = useState(false);
  const resolvedFileName = fileName || (compositionPlan ? buildFileName(compositionPlan) : 'beat-loop.mid');
  const trackCount = meta?.trackCount ?? compositionPlan?.tracks.length ?? 0;
  const totalNotes = meta?.totalNotes ?? (compositionPlan ? countNotes(compositionPlan) : 0);
  const generationTime = meta ? ` · ${(meta.generationTimeMs / 1000).toFixed(1)}s` : '';

  const handleDownloadFromPlan = async () => {
    if (!compositionPlan || downloading) return;

    setDownloading(true);
    try {
      const resp = await fetch('/api/generate/download-from-json', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...userStore.authHeaders },
        body: JSON.stringify({ compositionPlan }),
      });

      if (!resp.ok) throw new Error('Download failed');

      const blob = await resp.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = resolvedFileName;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      message.error('下载失败');
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="download-btn">
      <div>
        <div className="download-btn__name">{resolvedFileName}</div>
        <div className="download-btn__meta">
          {trackCount} 轨 · {totalNotes} 音符
          {meta?.tokensUsed ? ` · ${meta.tokensUsed} tokens` : ''}
          {generationTime}
        </div>
      </div>
      {id ? (
        <a href={getDownloadUrl(id)} download={resolvedFileName} className="download-btn__link">
          下载 MIDI
        </a>
      ) : (
        <button type="button" className="download-btn__link" onClick={handleDownloadFromPlan} disabled={downloading}>
          {downloading ? '下载中...' : '下载 MIDI'}
        </button>
      )}
    </div>
  );
}
