import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '../../src/server/app.ts';
import { type Db, openDb } from '../../src/server/db.ts';

let db: Db;
const post = (body: unknown) => request(createApp(db)).post('/api/bookings').send(body as object);
const valid = {
  room_id: 1,
  title: 'Roadmap review',
  date: '2026-12-01',
  start_time: '13:00',
  end_time: '14:00',
  attendees: 4,
};

function addBooking(room: number, title: string, start: string, end: string, date = '2026-12-01') {
  db.prepare(
    `INSERT INTO bookings (room_id, title, date, start_time, end_time, attendees, notes, user_id, created_at)
     VALUES (?, ?, ?, ?, ?, 2, NULL, 2, '2026-11-30T09:00:00')`,
  ).run(room, title, date, start, end);
}

beforeEach(() => {
  vi.stubEnv('APP_NOW', '2026-12-01T10:40');
  db = openDb(':memory:');
  db.prepare(
    `INSERT INTO rooms (id, name, floor, capacity, equipment) VALUES
     (1, 'Atlas', 2, 8, '[]'), (2, 'Harbor', 1, 4, '[]'), (3, 'Summit', 3, 12, '[]'), (5, 'Orchard', 3, 6, '[]')`,
  ).run();
});

afterEach(() => vi.unstubAllEnvs());

describe('POST /api/bookings', () => {
  it('AC-BAR-04: creates the booking for the current user with 201', async () => {
    const res = await post({ ...valid, notes: '  Bring cables ' });
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({ room_name: 'Atlas', mine: true, title: 'Roadmap review', notes: 'Bring cables' });
    const row = db.prepare('SELECT user_id, notes FROM bookings WHERE id = ?').get(res.body.id) as { user_id: number; notes: string };
    expect(row.user_id).toBe(1);
    expect(row.notes).toBe('Bring cables');
  });

  it('AC-BAR-04: stores blank notes as null', async () => {
    const res = await post({ ...valid, notes: '   ' });
    expect(res.status).toBe(201);
    expect(res.body.notes).toBeNull();
  });

  it('AC-BAR-05: rejects a missing title', async () => {
    const res = await post({ ...valid, title: '  ' });
    expect(res.status).toBe(400);
    expect(res.body.fields.title).toBeTruthy();
  });

  it('AC-BAR-06: rejects an unknown room', async () => {
    const res = await post({ ...valid, room_id: 42 });
    expect(res.status).toBe(400);
    expect(res.body.fields.room_id).toBeTruthy();
  });

  it('AC-BAR-07: rejects a past date', async () => {
    const res = await post({ ...valid, date: '2026-11-30' });
    expect(res.status).toBe(400);
    expect(res.body.fields.date).toBeTruthy();
  });

  it('AC-BAR-08: rejects times outside hours', async () => {
    const res = await post({ ...valid, start_time: '07:45', end_time: '18:15' });
    expect(res.status).toBe(400);
    expect(res.body.fields.start_time).toBeTruthy();
    expect(res.body.fields.end_time).toBeTruthy();
  });

  it('AC-BAR-09: rejects an end before the start', async () => {
    const res = await post({ ...valid, start_time: '14:00', end_time: '13:00' });
    expect(res.status).toBe(400);
    expect(res.body.fields.end_time).toBeTruthy();
  });

  it('AC-BAR-10: rejects more people than the room holds', async () => {
    const res = await post({ ...valid, attendees: 9 });
    expect(res.status).toBe(400);
    expect(res.body.fields.attendees).toBeTruthy();
    expect(db.prepare('SELECT COUNT(*) AS n FROM bookings').get()).toEqual({ n: 0 });
  });

  it('AC-BAR-05: rejects an empty body with a message per field', async () => {
    const res = await post({});
    expect(res.status).toBe(400);
    expect(Object.keys(res.body.fields).sort()).toEqual(['attendees', 'date', 'end_time', 'room_id', 'start_time', 'title']);
  });
});

describe('POST /api/bookings double-booking check', () => {
  beforeEach(() => {
    addBooking(1, 'Sprint review', '11:00', '12:30');
    addBooking(3, 'Client call', '09:00', '10:00');
  });

  it('AC-ADB-02: returns 409 with the conflicting booking', async () => {
    const res = await post({ ...valid, start_time: '11:00', end_time: '12:00' });
    expect(res.status).toBe(409);
    expect(res.body.conflict).toMatchObject({ title: 'Sprint review', start_time: '11:00', end_time: '12:30' });
  });

  it.each([
    ['inside', '11:30', '12:00'],
    ['partial', '12:00', '13:00'],
    ['containing', '10:30', '13:00'],
  ])('AC-ADB-01: refuses a %s overlap', async (_name, start_time, end_time) => {
    const res = await post({ ...valid, start_time, end_time });
    expect(res.status).toBe(409);
    expect(res.body.conflict.title).toBe('Sprint review');
  });

  it('AC-ADB-01: accepts a slot that only touches', async () => {
    const res = await post({ ...valid, start_time: '12:30', end_time: '13:30' });
    expect(res.status).toBe(201);
  });

  it('AC-ADB-03: lists free rooms large enough for the slot', async () => {
    const res = await post({ ...valid, start_time: '11:00', end_time: '12:00', attendees: 6 });
    expect(res.status).toBe(409);
    expect(res.body.free_rooms.map((r: { name: string }) => r.name)).toEqual(['Summit', 'Orchard']);
  });
});
