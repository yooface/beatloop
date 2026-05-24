import type { UsageGuide as UsageGuideType } from '../../types/composition';
import './UsageGuide.scss';

interface Props {
  guide: UsageGuideType;
}

function splitOverallNotes(text: string): string[] {
  return text
    .split(/\n+|(?:。|；|;)\s*/)
    .map(item => item.replace(/^[-•]\s*/, '').trim())
    .filter(Boolean)
    .slice(0, 10);
}

export default function UsageGuide({ guide }: Props) {
  const notes = splitOverallNotes(guide?.overallNotes || '');
  if (notes.length === 0) return null;

  return (
    <div className="usage-guide">
      <div className="usage-guide__title">整体制作建议</div>
      <ul className="usage-guide__overall-list">
        {notes.map((note, index) => (
          <li key={index}>{note}</li>
        ))}
      </ul>
    </div>
  );
}
