import { BadRequestException } from '@nestjs/common';
import { dashboardPeriod } from './dashboard.controller';

describe('dashboardPeriod', () => {
  const now = new Date(2026, 9, 8, 14);
  it('includes all of the selected final day', () => {
    const range = dashboardPeriod('custom', '2026-10-01', '2026-10-08', now);
    expect(range.start).toEqual(new Date(2026, 9, 1));
    expect(range.end).toEqual(new Date(2026, 9, 9));
  });
  it('uses exclusive month boundaries', () => {
    expect(dashboardPeriod('previous', undefined, undefined, now)).toEqual({
      start: new Date(2026, 8, 1), end: new Date(2026, 9, 1),
    });
  });
  it('rejects invalid calendar dates', () => {
    expect(() => dashboardPeriod('custom', '2026-02-30', '2026-03-01', now)).toThrow(BadRequestException);
  });
});
