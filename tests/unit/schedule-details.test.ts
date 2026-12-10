import { describe, expect, it } from 'vitest';
import { blockLabel, detailRows } from '../../src/web/pages/schedule-details.ts';
import type { BookingView } from '../../src/shared/types.ts';

const base: BookingView = {
  id: 1,
  room_id: 1,
  room_name: 'Atlas',
  title: 'Standup',
  date: '2026-12-01',
  start_time: '09:00',
  end_time: '09:30',
  attendees: 6,
  notes: null,
  mine: false,
};

const value = (b: BookingView, label: string) => detailRows(b).find((r) => r.label === label)?.value;

describe('schedule details', () => {
  it('AC-RD-01: blockLabel and rows describe the booking', () => {
    expect(blockLabel(base)).toBe('Standup, 9:00–9:30');
    expect(detailRows(base).map((r) => r.label)).toEqual(['Room', 'Date', 'Time', 'Attendees', 'Notes']);
    expect(value(base, 'Room')).toBe('Atlas');
    expect(value(base, 'Date')).toBe('Tuesday, Dec 1');
    expect(value(base, 'Time')).toBe('9:00–9:30');
    expect(value(base, 'Attendees')).toBe('6 people');
  });

  it('AC-RD-01: one attendee reads 1 person', () => {
    expect(value({ ...base, attendees: 1 }, 'Attendees')).toBe('1 person');
  });

  it('AC-RD-02: notes are shown trimmed', () => {
    expect(value({ ...base, notes: '  Bring mockups ' }, 'Notes')).toBe('Bring mockups');
  });

  it('AC-RD-03: null and blank notes read No notes', () => {
    expect(value(base, 'Notes')).toBe('No notes');
    expect(value({ ...base, notes: '   ' }, 'Notes')).toBe('No notes');
  });
});
