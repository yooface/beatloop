import type { GenerationMeta } from '../../types/composition';
import { getDownloadUrl } from '../../services/api-client';
import './DownloadButton.scss';

interface Props {
  id: string;
  fileName: string;
  meta: GenerationMeta;
}

export default function DownloadButton({ id, fileName, meta }: Props) {
  const downloadUrl = getDownloadUrl(id);

  return (
    <div className="download-btn">
      <div>
        <div className="download-btn__name">{fileName}</div>
        <div className="download-btn__meta">
          {meta.trackCount} 轨 · {meta.totalNotes} 音符
          {meta.tokensUsed ? ` · ${meta.tokensUsed} tokens` : ''}
          {' · '}{(meta.generationTimeMs / 1000).toFixed(1)}s
        </div>
      </div>
      <a href={downloadUrl} download={fileName} className="download-btn__link">
        下载 MIDI
      </a>
    </div>
  );
}
