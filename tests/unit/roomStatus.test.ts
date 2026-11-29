import { describe, expect, it } from 'vitest';
import { roomStatus } from '../../src/server/services/roomStatus.ts';

const b = (title: string, start_time: string, end_time: string) => ({ title, start_time, end_time });

describe('roomStatus', () => {
  it('AC-CRS-01 free until end of day with nothing booked', () => {
    expect(roomStatus([], '10:40')).toEqual({ free: true, until: 'end of day', next: null });
  });

  it('AC-CRS-02 busy inside a booking', () => {
    const s = roomStatus([b('A', '10:00', '11:00')], '10:40');
    expect(s.free).toBe(false);
    expect(s.until).toBe('11:00');
  });

  it('AC-CRS-03 booking ending exactly at now leaves the room free', () => {
    const s = roomStatus([b('A', '10:00', '10:40'), b('B', '13:00', '14:00')], '10:40');
    expect(s.free).toBe(true);
    expect(s.until).toBe('13:00');
  });

  it('AC-CRS-04 back-to-back bookings merge into one busy block', () => {
    const s = roomStatus([b('B', '11:00', '12:30'), b('A', '10:00', '11:00')], '10:40');
    expect(s.free).toBe(false);
    expect(s.until).toBe('12:30');
  });

  it('AC-CRS-05 free until the next booking and next names it', () => {
    const s = roomStatus([b('Interview', '13:00', '14:00')], '10:40');
    expect(s).toEqual({ free: true, until: '13:00', next: { title: 'Interview', start_time: '13:00' } });
  });

  it('AC-CRS-06 next skips the current booking', () => {
    const s = roomStatus([b('Design crit', '10:00', '11:00'), b('Sprint review', '11:00', '12:30')], '10:40');
    expect(s.next).toEqual({ title: 'Sprint review', start_time: '11:00' });
  });

  it('AC-CRS-07 booking starting exactly at now makes the room busy', () => {
    const s = roomStatus([b('A', '10:40', '11:00')], '10:40');
    expect(s.free).toBe(false);
    expect(s.until).toBe('11:00');
  });
});
