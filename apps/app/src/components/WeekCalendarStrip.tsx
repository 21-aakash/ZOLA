interface WeekCalendarStripProps {
  selectedDate: string; // YYYY-MM-DD
  onSelectDate: (date: string) => void;
  loggedDates: string[];
  expanded: boolean;
}

const DAY_LETTERS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

function toIsoDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function getMondayOfWeek(dateStr: string): Date {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  const dayOfWeek = (dt.getDay() + 6) % 7; // 0 = Mon
  dt.setDate(dt.getDate() - dayOfWeek);
  return dt;
}

export function WeekCalendarStrip({
  selectedDate,
  onSelectDate,
  loggedDates,
  expanded,
}: WeekCalendarStripProps) {
  const loggedSet = new Set(loggedDates);
  const monday = getMondayOfWeek(selectedDate);
  const weekDays = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    return toIsoDate(d);
  });

  const [selYear, selMonth] = selectedDate.split('-').map(Number);
  const firstOfMonth = new Date(selYear, selMonth - 1, 1);
  const startPad = (firstOfMonth.getDay() + 6) % 7;
  const daysInMonth = new Date(selYear, selMonth, 0).getDate();
  const monthCells: Array<string | null> = [
    ...Array.from({ length: startPad }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) =>
      `${selYear}-${String(selMonth).padStart(2, '0')}-${String(i + 1).padStart(2, '0')}`,
    ),
  ];

  const renderDayBtn = (iso: string, label: number) => {
    const isSelected = iso === selectedDate;
    const hasLog = loggedSet.has(iso);
    return (
      <button
        key={iso}
        type="button"
        onClick={() => onSelectDate(iso)}
        aria-label={iso}
        style={{
          width: 36,
          height: 36,
          borderRadius: '50%',
          border: 'none',
          background: isSelected ? 'var(--zc-primary)' : 'transparent',
          color: isSelected ? '#ffffff' : 'var(--zc-text)',
          fontWeight: isSelected ? 700 : 500,
          fontSize: 14,
          cursor: 'pointer',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          margin: '0 auto',
          position: 'relative',
        }}
      >
        <span>{label}</span>
        {hasLog && (
          <span
            style={{
              width: 4,
              height: 4,
              borderRadius: '50%',
              background: isSelected ? '#ffffff' : 'var(--zc-primary)',
              position: 'absolute',
              bottom: 3,
            }}
          />
        )}
      </button>
    );
  };

  return (
    <div className="zc-card" style={{ padding: '12px 10px' }}>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(7, 1fr)',
          textAlign: 'center',
          fontSize: 12,
          color: 'var(--zc-text-muted)',
          marginBottom: 6,
        }}
      >
        {DAY_LETTERS.map((l, idx) => (
          <div key={idx}>{l}</div>
        ))}
      </div>

      {!expanded ? (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', textAlign: 'center' }}>
          {weekDays.map((iso) => renderDayBtn(iso, Number(iso.split('-')[2])))}
        </div>
      ) : (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(7, 1fr)',
            rowGap: 6,
            textAlign: 'center',
          }}
        >
          {monthCells.map((iso, idx) =>
            iso ? renderDayBtn(iso, Number(iso.split('-')[2])) : <div key={`pad-${idx}`} />,
          )}
        </div>
      )}
    </div>
  );
}
