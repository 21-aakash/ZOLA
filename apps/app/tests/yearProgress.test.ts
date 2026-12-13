import { getYearProgress, isLeapYear } from '../src/lib/date/yearProgress';

describe('yearProgress calculations', () => {
  it('computes mid-year 50% progress accurately', () => {
    // July 2, 2026 is day 183 of 365 -> 183 / 365 = 50.13% -> 50%
    const res = getYearProgress(new Date(2026, 6, 2));
    expect(res.year).toBe(2026);
    expect(res.totalDays).toBe(365);
    expect(res.dayOfYear).toBe(183);
    expect(res.daysLeft).toBe(182);
    expect(res.percentPassed).toBe(50);
  });

  it('handles leap years (366 days) and New Year day', () => {
    expect(isLeapYear(2024)).toBe(true);
    expect(isLeapYear(2026)).toBe(false);

    const jan1 = getYearProgress(new Date(2024, 0, 1));
    expect(jan1.totalDays).toBe(366);
    expect(jan1.dayOfYear).toBe(1);
    expect(jan1.daysLeft).toBe(365);
  });
});
