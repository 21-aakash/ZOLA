export interface YearProgress {
  year: number;
  totalDays: number;
  dayOfYear: number;
  daysLeft: number;
  percentPassed: number;
}

export function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

/**
 * Computes exact day-of-year, days remaining, and percentage of the year elapsed.
 */
export function getYearProgress(now: Date = new Date()): YearProgress {
  const year = now.getFullYear();
  const totalDays = isLeapYear(year) ? 366 : 365;
  const startOfYear = new Date(year, 0, 1);
  const currentDayStart = new Date(year, now.getMonth(), now.getDate());
  const diffDays = Math.round(
    (currentDayStart.getTime() - startOfYear.getTime()) / (1000 * 60 * 60 * 24),
  );
  const dayOfYear = Math.min(totalDays, Math.max(1, diffDays + 1));
  const daysLeft = Math.max(0, totalDays - dayOfYear);
  const percentPassed = Math.round((dayOfYear / totalDays) * 100);

  return {
    year,
    totalDays,
    dayOfYear,
    daysLeft,
    percentPassed,
  };
}
