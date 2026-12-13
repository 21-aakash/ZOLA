interface MacroRingProps {
  label: string;
  consumed: number;
  target: number;
  color: string;
  compactCard?: boolean;
}

export function MacroRing({ label, consumed, target, color, compactCard = false }: MacroRingProps) {
  const size = compactCard ? 44 : 56;
  const strokeWidth = compactCard ? 4.5 : 5;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const ratio = target > 0 ? Math.min(1, Math.max(0, consumed / target)) : 0;
  const dashOffset = circumference * (1 - ratio);
  const remaining = Math.max(0, Math.round(target - consumed));

  return (
    <div
      style={
        compactCard
          ? {
              background: 'var(--zc-surface)',
              border: '1px solid var(--zc-border)',
              borderRadius: 18,
              padding: '12px 10px',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              minWidth: 0,
            }
          : { display: 'flex', flexDirection: 'column', alignItems: 'center', flex: 1 }
      }
    >
      {compactCard && (
        <div style={{ textAlign: 'center', marginBottom: 8 }}>
          <div style={{ fontSize: 16, fontWeight: 700, color: 'var(--zc-text)' }}>
            {remaining}g
          </div>
          <div style={{ fontSize: 11, color: 'var(--zc-text-muted)' }}>
            {label} Left
          </div>
        </div>
      )}

      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="var(--zc-ring-track)"
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          strokeLinecap="round"
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </svg>

      {!compactCard && (
        <>
          <div style={{ marginTop: 6, fontSize: 15, fontWeight: 700 }}>
            <span style={{ color }}>{Math.round(consumed)}</span>
            <span style={{ color: 'var(--zc-text-muted)', fontWeight: 500, fontSize: 13 }}>
              /{target}
            </span>
          </div>
          <div style={{ fontSize: 12, color: 'var(--zc-text-muted)' }}>{label}</div>
        </>
      )}
    </div>
  );
}
