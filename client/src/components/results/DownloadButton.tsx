import type { GenerationMeta } from 'shared';
import { getDownloadUrl } from '../../services/api-client';

interface Props {
  id: string;
  fileName: string;
  meta: GenerationMeta;
}

export default function DownloadButton({ id, fileName, meta }: Props) {
  const downloadUrl = getDownloadUrl(id);

  return (
    <div style={{
      background: 'var(--bg-secondary)',
      borderRadius: 'var(--radius-lg)',
      padding: 20,
      border: '1px solid var(--border)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 16,
      flexWrap: 'wrap',
    }}>
      <div>
        <div style={{ fontSize: '14px', fontWeight: 600, color: 'var(--text-primary)' }}>
          {fileName}
        </div>
        <div style={{ fontSize: '11px', color: 'var(--text-tertiary)', marginTop: 4 }}>
          {meta.trackCount} 轨 · {meta.totalNotes} 音符
          {meta.tokensUsed ? ` · ${meta.tokensUsed} tokens` : ''}
          {' · '}{(meta.generationTimeMs / 1000).toFixed(1)}s
        </div>
      </div>
      <a
        href={downloadUrl}
        download={fileName}
        style={{
          display: 'inline-block',
          padding: '12px 28px',
          background: 'var(--accent-primary)',
          color: '#000',
          fontWeight: 700,
          fontSize: '15px',
          borderRadius: 'var(--radius-lg)',
          textDecoration: 'none',
          whiteSpace: 'nowrap',
        }}
      >
        下载 MIDI
      </a>
    </div>
  );
}
