const { getMonthStart, getPreviousMonthRange } = require('../src/utils/dateRanges');

describe('date ranges', () => {
  test('month start', () => {
    expect(getMonthStart('2026-10-15')).toBe('2026-10-01');
  });

  test('previous month (assignment example)', () => {
    expect(getPreviousMonthRange('2026-10-15')).toEqual({ from: '2026-09-01', to: '2026-09-30' });
  });

  test('previous month of January is December of the previous year', () => {
    expect(getPreviousMonthRange('2026-01-15')).toEqual({ from: '2025-12-01', to: '2025-12-31' });
  });

  test('February in a normal and a leap year', () => {
    expect(getPreviousMonthRange('2026-03-10').to).toBe('2026-02-28');
    expect(getPreviousMonthRange('2024-03-10').to).toBe('2024-02-29');
  });
});