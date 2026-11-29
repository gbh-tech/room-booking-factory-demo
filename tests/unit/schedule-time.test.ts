import { describe, expect, it } from 'vitest';
import { CLOSE_TIME, OPEN_TIME, SLOT_MINUTES as SERVER_SLOT } from '../../src/server/config.ts';
import {
  DAY_END,
  DAY_START,
  SLOT_MINUTES,
  addDays,
  blockPosition,
  formatClock,
  formatDayLabel,
  isValidDate,
  nowPercent,
  offsetPercent,
  timeAtFraction,
  toDateString,
  toTimeString,
} from '../../src/web/schedule-time.ts';

describe('schedule-time', () => {
  it('AC-STDTOAR-08 positions 08:00, 18:00 and a range', () => {
    expect(offsetPercent('08:00')).toBe(0);
    expect(offsetPercent('18:00')).toBe(100);
    expect(offsetPercent('13:00')).toBe(50);
    expect(offsetPercent('06:00')).toBe(0);
    expect(offsetPercent('20:00')).toBe(100);
    expect(blockPosition('10:00', '11:00')).toEqual({ left: 20, width: 10 });
    expect(blockPosition('08:00', '12:00')).toEqual({ left: 0, width: 40 });
  });

  it('AC-STDTOAR-05 nowPercent is null outside 08:00-18:00', () => {
    expect(nowPercent('10:40')).toBeCloseTo(26.667, 2);
    expect(nowPercent('07:59')).toBeNull();
    expect(nowPercent('18:01')).toBeNull();
    expect(nowPercent('08:00')).toBe(0);
  });

  it('AC-SABFAES-02 snaps down to 15 minutes', () => {
    const at = (hhmm: string) => (parseInt(hhmm, 10) * 60 + Number(hhmm.slice(3)) - 480) / 600;
    expect(timeAtFraction(0)).toBe('08:00');
    expect(timeAtFraction(at('12:44'))).toBe('12:30');
    expect(timeAtFraction(at('12:30'))).toBe('12:30');
    expect(timeAtFraction(at('12:29'))).toBe('12:15');
  });

  it('AC-SABFAES-03 end of day clamps to 17:45', () => {
    expect(timeAtFraction(1)).toBe('17:45');
    expect(timeAtFraction(1.2)).toBe('17:45');
    expect(timeAtFraction(-0.1)).toBe('08:00');
  });

  it('AC-MBD-07 day arithmetic across month and year', () => {
    expect(addDays('2026-11-30', 1)).toBe('2026-12-01');
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2026-12-01', -1)).toBe('2026-11-30');
    expect(isValidDate('2026-12-01')).toBe(true);
    expect(isValidDate('2026-02-30')).toBe(false);
    expect(isValidDate('abc')).toBe(false);
  });

  it('AC-MBD-01 formats labels, clocks and server time parts', () => {
    expect(formatDayLabel('2026-12-01')).toBe('Tuesday, Dec 1');
    expect(formatDayLabel('2026-11-30')).toBe('Monday, Nov 30');
    expect(formatClock('09:00')).toBe('9:00');
    expect(formatClock('17:30')).toBe('17:30');
    const d = new Date(2026, 11, 1, 10, 40);
    expect(toDateString(d)).toBe('2026-12-01');
    expect(toTimeString(d)).toBe('10:40');
  });

  it('AC-STDTOAR-08 web constants match the server config', () => {
    expect(DAY_START).toBe(OPEN_TIME);
    expect(DAY_END).toBe(CLOSE_TIME);
    expect(SLOT_MINUTES).toBe(SERVER_SLOT);
  });
});
