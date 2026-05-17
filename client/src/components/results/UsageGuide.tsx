import type { UsageGuide as UsageGuideType } from 'shared';

interface Props {
  guide: UsageGuideType;
}

export default function UsageGuide({ guide }: Props) {
  return (
    <div style={{ background: 'var(--bg-secondary)', borderRadius: 'var(--radius-lg)', padding: 20, border: '1px solid var(--border)' }}>
      <div style={{ fontWeight: 600, marginBottom: 16, fontSize: '16px' }}>使用指南</div>

      {/* Per-track guide */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {guide?.perTrack?.map((t, idx) => (
          <div key={idx} style={{
            padding: 12,
            background: 'var(--bg-primary)',
            borderRadius: 'var(--radius-md)',
          }}>
            <div style={{ fontSize: '14px', fontWeight: 600, color: 'var(--text-primary)', marginBottom: 4 }}>
              {t.trackName}
            </div>
            <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginBottom: 4 }}>
              {t.midiChannel != null ? `通道 ${t.midiChannel + 1} · ` : ''}加载 <strong>{t.instrument}</strong>
            </div>
            <div style={{ fontSize: '12px', color: 'var(--accent-primary)' }}>
              {t.suggestedVST}
            </div>
            {t.mixNotes && (
              <div style={{ fontSize: '11px', color: 'var(--text-tertiary)', marginTop: 4, fontStyle: 'italic' }}>
                混音: {t.mixNotes}
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Overall notes */}
      {guide.overallNotes && (
        <div style={{
          marginTop: 16,
          padding: 12,
          background: 'var(--accent-muted)',
          borderRadius: 'var(--radius-md)',
          borderLeft: '3px solid var(--accent-primary)',
        }}>
          <div style={{ fontSize: '12px', color: 'var(--text-secondary)', fontWeight: 600, marginBottom: 4 }}>
            整体制作建议
          </div>
          <div style={{ fontSize: '12px', color: 'var(--text-secondary)', lineHeight: 1.7 }}>
            {guide.overallNotes}
          </div>
        </div>
      )}
    </div>
  );
}
