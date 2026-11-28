import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../../src/server/app.ts';
import { type Db, openDb } from '../../src/server/db.ts';

let db: Db;
const get = (qs: string) => request(createApp(db)).get(`/api/bookings${qs}`);

function addBooking(room: number, title: string, date: string, start: string, end: string, user = 2) {
  db.prepare(
    `INSERT INTO bookings (room_id, title, date, start_time, end_time, attendees, notes, user_id, created_at)
     VALUES (?, ?, ?, ?, ?, 2, NULL, ?, '2026-11-30T09:00:00')`,
  ).run(room, title, date, start, end, user);
}

beforeEach(() => {
  db = openDb(':memory:');
  db.prepare("INSERT INTO rooms (id, name, floor, capacity, equipment) VALUES (1, 'Atlas', 2, 8, '[]'), (2, 'Summit', 3, 12, '[]')").run();
});

describe('GET /api/bookings', () => {
  it('AC-RADB-01: filters by date with room name', async () => {
    addBooking(1, 'A', '2026-12-01', '09:00', '10:00');
    addBooking(1, 'B', '2026-12-02', '09:00', '10:00');
    const res = await get('?date=2026-12-01');
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(1);
    expect(res.body[0]).toMatchObject({ title: 'A', room_name: 'Atlas', date: '2026-12-01' });
    expect(res.body[0]).not.toHaveProperty('user_id');
  });

  it('AC-RADB-02: sets mine for the current user', async () => {
    addBooking(1, 'Mine', '2026-12-01', '09:00', '10:00', 1);
    addBooking(2, 'Theirs', '2026-12-01', '09:00', '10:00', 3);
    const res = await get('?date=2026-12-01');
    const mine = Object.fromEntries(res.body.map((b: { title: string; mine: boolean }) => [b.title, b.mine]));
    expect(mine).toEqual({ Mine: true, Theirs: false });
  });

  it('AC-RADB-03: filters by room', async () => {
    addBooking(1, 'A', '2026-12-01', '09:00', '10:00');
    addBooking(2, 'S', '2026-12-01', '09:00', '10:00');
    const res = await get('?date=2026-12-01&room_id=1');
    expect(res.body.map((b: { room_name: string }) => b.room_name)).toEqual(['Atlas']);
  });

  it('AC-RADB-04: empty day', async () => {
    const res = await get('?date=2026-12-05');
    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });

  it('AC-RADB-05: rejects invalid query', async () => {
    const noDate = await get('');
    expect(noDate.status).toBe(400);
    expect(noDate.body.error).toContain('date');
    const badDate = await get('?date=2026-13-40');
    expect(badDate.status).toBe(400);
    expect(badDate.body.error).toContain('date');
    const badRoom = await get('?date=2026-12-01&room_id=abc');
    expect(badRoom.status).toBe(400);
    expect(badRoom.body.error).toContain('room_id');
  });

  it('AC-RADB-06: ordered by start time then room name', async () => {
    addBooking(1, 'Late', '2026-12-01', '15:00', '16:00');
    addBooking(2, 'Summit 10', '2026-12-01', '10:00', '11:00');
    addBooking(1, 'Atlas 10', '2026-12-01', '10:00', '11:00');
    addBooking(1, 'Early', '2026-12-01', '08:30', '09:00');
    const res = await get('?date=2026-12-01');
    expect(res.body.map((b: { title: string }) => b.title)).toEqual(['Early', 'Atlas 10', 'Summit 10', 'Late']);
  });
});
