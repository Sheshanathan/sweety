const {
  isValidTimeZone,
  isValidDateString,
  getTodayDateString,
  isFutureDate,
  getMonthToDateRange,
  getPreviousMonthRange,
} = require('../src/utils/date');

describe('date utilities', () => {
  test('validates calendar dates including leap years', () => {
    expect(isValidDateString('2024-02-29')).toBe(true);
    expect(isValidDateString('2026-02-29')).toBe(false);
    expect(isValidDateString('2026-13-01')).toBe(false);
    expect(isValidDateString('not-a-date')).toBe(false);
  });

  test('validates IANA timezones safely', () => {
    expect(isValidTimeZone('Asia/Kolkata')).toBe(true);
    expect(isValidTimeZone('UTC')).toBe(true);
    expect(isValidTimeZone('Invalid/Zone')).toBe(false);
    expect(isValidTimeZone('')).toBe(false);
  });

  test('computes today date string in valid timezone and falls back safely', () => {
    const istToday = getTodayDateString('Asia/Kolkata');
    const fallbackToday = getTodayDateString('Invalid/Zone');
    expect(istToday).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(fallbackToday).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(isFutureDate('2999-01-01', 'UTC')).toBe(true);
    expect(isFutureDate('2020-01-01', 'UTC')).toBe(false);
  });

  test('computes month-to-date and previous-month ranges accurately', () => {
    expect(getMonthToDateRange('2026-10-15')).toMatchObject({
      start: '2026-10-01',
      end: '2026-10-15',
    });
    expect(getPreviousMonthRange('2026-01-15')).toMatchObject({
      start: '2025-12-01',
      end: '2025-12-31',
    });
    expect(getPreviousMonthRange('2024-03-10')).toMatchObject({
      start: '2024-02-01',
      end: '2024-02-29',
    });
  });
});
