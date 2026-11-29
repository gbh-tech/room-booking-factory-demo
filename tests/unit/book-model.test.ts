import { describe, expect, it } from 'vitest';
import { addMinutes, conflictText, formatTime, formFromQuery } from '../../src/web/book/model.ts';

const rooms = [
  { id: 1, name: 'Atlas', floor: 2, capacity: 8, equipment: [] },
  { id: 2, name: 'Harbor', floor: 1, capacity: 4, equipment: [] },
];
const q = (s: string) => new URLSearchParams(s);

describe('time helpers', () => {
  it('adds minutes across the hour', () => {
    expect(addMinutes('13:00', 60)).toBe('14:00');
    expect(addMinutes('09:45', 30)).toBe('10:15');
  });
  it('formats times without a leading zero', () => {
    expect(formatTime('09:00')).toBe('9:00');
    expect(formatTime('12:30')).toBe('12:30');
  });
});

describe('formFromQuery', () => {
  it('AC-BAR-01: reads room, date and start and sets end an hour later', () => {
    expect(formFromQuery(q('room=1&date=2026-12-01&start=13:00'), rooms, '2026-12-01')).toEqual({
      roomId: 1, date: '2026-12-01', start: '13:00', end: '14:00', attendees: 1,
    });
  });

  it('AC-BAR-12: defaults when the link names nothing', () => {
    expect(formFromQuery(q(''), rooms, '2026-12-01')).toEqual({
      roomId: 1, date: '2026-12-01', start: '', end: '', attendees: 1,
    });
  });

  it('AC-BAR-12: falls back to defaults for unknown values', () => {
    const f = formFromQuery(q('room=99&date=soon&start=late'), rooms, '2026-12-01');
    expect(f).toMatchObject({ roomId: 1, date: '2026-12-01', start: '', end: '' });
  });
});

describe('conflictText', () => {
  const conflict = { title: 'Sprint review', start_time: '11:00', end_time: '12:30' };

  it('AC-ADB-04: names the booking and the free rooms', () => {
    expect(conflictText('Atlas', conflict, [{ name: 'Summit' }, { name: 'Orchard' }])).toEqual({
      title: 'Atlas is already booked 11:00–12:30',
      body: '“Sprint review” overlaps this time. Pick another time, or try Summit or Orchard, which are free.',
    });
  });

  it('AC-ADB-04: uses the singular for one free room', () => {
    expect(conflictText('Atlas', conflict, [{ name: 'Summit' }]).body).toBe(
      '“Sprint review” overlaps this time. Pick another time, or try Summit, which is free.',
    );
  });

  it('AC-ADB-08: says no other room is free when none is', () => {
    const c = { title: 'Quarterly planning', start_time: '08:00', end_time: '12:00' };
    expect(conflictText('Lighthouse', c, [])).toEqual({
      title: 'Lighthouse is already booked 8:00–12:00',
      body: '“Quarterly planning” overlaps this time. Pick another time; no other room with enough space is free then.',
    });
  });
});
