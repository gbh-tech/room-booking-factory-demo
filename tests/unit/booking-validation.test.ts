import { describe, expect, it } from 'vitest';
import { validateBooking } from '../../src/server/services/booking-validation.ts';

const rooms = [
  { id: 1, name: 'Atlas', floor: 2, capacity: 8, equipment: [] },
  { id: 4, name: 'Cove', floor: 1, capacity: 2, equipment: [] },
];
const ctx = { rooms, today: '2026-12-01' };
const base = {
  room_id: 1,
  title: 'Roadmap',
  date: '2026-12-01',
  start_time: '09:00',
  end_time: '10:00',
  attendees: 4,
};
const check = (patch: Record<string, unknown>) => validateBooking({ ...base, ...patch }, ctx);
const fieldsOf = (patch: Record<string, unknown>) => {
  const r = check(patch);
  return r.ok ? {} : r.fields;
};

describe('validateBooking', () => {
  it('accepts a valid booking and trims the title', () => {
    const r = check({ title: '  Roadmap  ', notes: undefined });
    expect(r).toEqual({ ok: true, value: { ...base, notes: null } });
  });

  it('AC-BAR-05: requires a title after trimming', () => {
    expect(fieldsOf({ title: '   ' }).title).toBeTruthy();
    expect(fieldsOf({ title: undefined }).title).toBeTruthy();
  });

  it('AC-BAR-06: requires a known room', () => {
    expect(fieldsOf({ room_id: 99 }).room_id).toBeTruthy();
    expect(fieldsOf({ room_id: '1' }).room_id).toBeTruthy();
  });

  it('AC-BAR-07: rejects a date in the past; today passes', () => {
    expect(fieldsOf({ date: '2026-11-30' }).date).toBeTruthy();
    expect(fieldsOf({ date: '2026-12-01' }).date).toBeUndefined();
    expect(fieldsOf({ date: '2026-02-31' }).date).toBeTruthy();
    expect(fieldsOf({ date: 'tomorrow' }).date).toBeTruthy();
  });

  it('AC-BAR-08: rejects times outside hours or off the 15-minute step', () => {
    expect(fieldsOf({ start_time: '07:45' }).start_time).toBeTruthy();
    expect(fieldsOf({ end_time: '18:15' }).end_time).toBeTruthy();
    expect(fieldsOf({ start_time: '10:10', end_time: '11:00' }).start_time).toBeTruthy();
    expect(fieldsOf({ start_time: 'abc' }).start_time).toBeTruthy();
    expect(check({ start_time: '08:00', end_time: '09:00' }).ok).toBe(true);
    expect(check({ start_time: '17:00', end_time: '18:00' }).ok).toBe(true);
  });

  it('AC-BAR-09: rejects an end that is not after the start', () => {
    expect(fieldsOf({ start_time: '10:00', end_time: '10:00' }).end_time).toBeTruthy();
    expect(fieldsOf({ start_time: '10:00', end_time: '09:00' }).end_time).toBeTruthy();
  });

  it('AC-BAR-10: rejects more attendees than capacity; equal passes', () => {
    expect(fieldsOf({ attendees: 9 }).attendees).toBeTruthy();
    expect(check({ attendees: 8 }).ok).toBe(true);
    expect(fieldsOf({ attendees: 0 }).attendees).toBeTruthy();
    expect(fieldsOf({ attendees: 1.5 }).attendees).toBeTruthy();
  });

  it('skips the capacity check for an unknown room', () => {
    expect(fieldsOf({ room_id: 99, attendees: 50 }).attendees).toBeUndefined();
  });

  it('accepts a string or null for notes and rejects other types', () => {
    expect(check({ notes: 'hi' }).ok).toBe(true);
    expect(check({ notes: null }).ok).toBe(true);
    expect(fieldsOf({ notes: 5 }).notes).toBeTruthy();
  });

  it('treats a non-object body as all fields missing', () => {
    const r = validateBooking(null, ctx);
    expect(r.ok).toBe(false);
  });
});
