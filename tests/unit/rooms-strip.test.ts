import { describe, expect, it } from 'vitest';
import { busyRanges, stripLabel, stripNow, stripSegment } from '../../src/web/pages/rooms-strip.ts';

const b = (start_time: string, end_time: string) => ({ start_time, end_time });

describe('rooms-strip', () => {
  it('AC-RDS-07 stripSegment positions', () => {
    expect(stripSegment('09:00', '12:30')).toEqual({ left: 10, width: 35 });
    expect(stripSegment('08:00', '18:00')).toEqual({ left: 0, width: 100 });
  });

  it('AC-RDS-03 stripNow is null outside the day', () => {
    expect(stripNow('10:40')).toBeCloseTo(26.67, 1);
    expect(stripNow('07:59')).toBeNull();
    expect(stripNow('18:01')).toBeNull();
  });

  it('AC-RDS-08 busyRanges joins touching bookings', () => {
    const list = [b('15:00', '17:00'), b('08:00', '12:00'), b('12:00', '13:00')];
    expect(busyRanges(list)).toEqual([
      { start: '08:00', end: '13:00' },
      { start: '15:00', end: '17:00' },
    ]);
    expect(stripLabel(list)).toBe('Today: Busy 08:00–13:00, 15:00–17:00');
    expect(stripLabel([])).toBe('Today: Free all day');
  });
});
