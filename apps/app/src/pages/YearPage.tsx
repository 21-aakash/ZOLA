import { ArrowLeft, CalendarDays } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { BottomNavBar } from '../components/BottomNavBar';
import { getYearProgress } from '../lib/date/yearProgress';

export function YearPage() {
  const navigate = useNavigate();
  const { year, totalDays, dayOfYear, daysLeft, percentPassed } = getYearProgress();

  const dots = Array.from({ length: totalDays }, (_, idx) => {
    const dayNum = idx + 1;
    const isPast = dayNum < dayOfYear;
    const isToday = dayNum === dayOfYear;
    return { dayNum, isPast, isToday };
  });

  return (
    <div className="zc-shell">
      <header
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: 16,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <button
            type="button"
            onClick={() => navigate('/dashboard')}
            aria-label="Back"
            style={{ background: 'transparent', border: 'none', cursor: 'pointer', padding: 4 }}
          >
            <ArrowLeft size={20} />
          </button>
          <h1 style={{ margin: 0, fontSize: 22 }}>Life</h1>
        </div>

        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
            background: 'var(--zc-btn-bg)',
            color: 'var(--zc-btn-fg)',
            padding: '7px 14px',
            borderRadius: 999,
            fontSize: 13,
            fontWeight: 600,
          }}
        >
          <CalendarDays size={14} /> Year
        </div>
      </header>

      <div className="zc-card" style={{ padding: 18 }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 10,
            marginBottom: 18,
          }}
        >
          <span style={{ fontSize: 24, fontWeight: 800, letterSpacing: '-0.02em' }}>
            {year}
          </span>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={statPill} title={`${percentPassed}% of ${year} passed`}>
              {percentPassed}%
            </span>
            <span style={statPill} title="Days passed">
              {dayOfYear}
            </span>
            <span style={{ fontSize: 13, color: 'var(--zc-text-muted)', fontWeight: 600 }}>
              {daysLeft} days left
            </span>
          </div>
        </div>

        <div
          aria-label={`${year} year progress: ${percentPassed}% passed, ${daysLeft} days left`}
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(19, minmax(0, 1fr))',
            gap: 6,
            justifyItems: 'center',
          }}
        >
          {dots.map(({ dayNum, isPast, isToday }) => (
            <span
              key={dayNum}
              title={`Day ${dayNum} of ${totalDays}`}
              style={{
                width: 9,
                height: 9,
                borderRadius: '50%',
                background: isToday
                  ? '#ffffff'
                  : isPast
                    ? 'var(--zc-primary)'
                    : 'var(--zc-surface-muted)',
                border: isToday
                  ? '2.5px solid var(--zc-primary)'
                  : isPast
                    ? 'none'
                    : '1px solid var(--zc-border)',
                boxShadow: isToday ? '0 0 0 2px var(--zc-primary-soft)' : 'none',
              }}
            />
          ))}
        </div>

        <div
          style={{
            marginTop: 18,
            paddingTop: 12,
            borderTop: '1px solid var(--zc-border)',
            display: 'flex',
            justifyContent: 'space-between',
            fontSize: 12,
            color: 'var(--zc-text-muted)',
          }}
        >
          <span>{percentPassed}% of {year} passed</span>
          <span>Every day matters</span>
        </div>
      </div>

      <BottomNavBar onAddClick={() => navigate('/dashboard')} />
    </div>
  );
}

const statPill: React.CSSProperties = {
  background: 'var(--zc-surface-muted)',
  border: '1px solid var(--zc-border)',
  borderRadius: 999,
  padding: '4px 10px',
  fontSize: 12,
  fontWeight: 700,
};
