import type { UsageGuide as UsageGuideType } from '../../types/composition';
import './UsageGuide.scss';

interface Props {
  guide: UsageGuideType;
}

export default function UsageGuide({ guide }: Props) {
  return (
    <div className="usage-guide">
      <div className="usage-guide__title">使用指南</div>

      <div className="usage-guide__tracks">
        {guide?.perTrack?.map((t, idx) => (
          <div key={idx} className="usage-guide__track">
            <div className="usage-guide__track-name">{t.trackName}</div>
            <div className="usage-guide__track-chan">
              {t.midiChannel != null ? `通道 ${t.midiChannel + 1} · ` : ''}加载 <strong>{t.instrument}</strong>
            </div>
            <div className="usage-guide__track-vst">{t.suggestedVST}</div>
            {t.mixNotes && (
              <div className="usage-guide__track-mix">混音: {t.mixNotes}</div>
            )}
          </div>
        ))}
      </div>

      {guide.overallNotes && (
        <div className="usage-guide__overall">
          <div className="usage-guide__overall-title">整体制作建议</div>
          <div className="usage-guide__overall-text">{guide.overallNotes}</div>
        </div>
      )}
    </div>
  );
}
