import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '../../src/server/app.ts';
import { type Db, openDb } from '../../src/server/db.ts';

let db: Db;
const list = (qs: string) => request(createApp(db)).get(`/api/me/bookings${qs}`);
const del = (id: string | number) => request(createApp(db)).delete(`/api/bookings/${id}`);

function addBooking(room: number, title: string, date: string, start: string, end: string, user = 1): number {
  const r = db.prepare(
    `INSERT INTO bookings (room_id, title, date, start_time, end_time, attendees, notes, user_id, created_at)
     VALUES (?, ?, ?, ?, ?, 2, NULL, ?, '2026-11-30T09:00:00')`,
  ).run(room, title, date, start, end, user);
  return Number(r.lastInsertRowid);
}

const exists = (id: number) => db.prepare('SELECT 1 FROM bookings WHERE id = ?').get(id) !== undefined;
const titles = (body: { title: string }[]) => body.map((b) => b.title);

beforeEach(() => {
  vi.stubEnv('APP_NOW', '2026-12-01T10:40');
  db = openDb(':memory:');
  db.prepare("INSERT INTO rooms (id, name, floor, capacity, equipment) VALUES (1, 'Atlas', 2, 8, '[]'), (2, 'Summit', 3, 12, '[]')").run();
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('GET /api/me/bookings', () => {
  it('AC-RMUAPB-02: in-progress booking is upcoming', async () => {
    addBooking(1, 'Running', '2026-12-01', '10:00', '11:00');
    const up = await list('?scope=upcoming');
    const past = await list('?scope=past');
    expect(titles(up.body)).toEqual(['Running']);
    expect(past.body).toEqual([]);
  });

  it('AC-RMUAPB-03: past is most recent first and only ended', async () => {
    addBooking(1, 'Yesterday', '2026-11-30', '09:00', '10:00');
    addBooking(1, 'Last week', '2026-11-24', '09:00', '10:00');
    addBooking(1, 'Earlier today', '2026-12-01', '08:00', '09:00');
    addBooking(1, 'Later today', '2026-12-01', '14:00', '15:00');
    const res = await list('?scope=past');
    expect(res.status).toBe(200);
    expect(titles(res.body)).toEqual(['Earlier today', 'Yesterday', 'Last week']);
  });

  it("AC-RMUAPB-04: only current user's bookings with room names", async () => {
    addBooking(2, 'Later', '2026-12-02', '09:00', '10:00');
    addBooking(1, 'Sooner', '2026-12-01', '13:00', '14:00');
    addBooking(1, 'Theirs', '2026-12-01', '12:00', '13:00', 2);
    const res = await list('?scope=upcoming');
    expect(titles(res.body)).toEqual(['Sooner', 'Later']);
    expect(res.body[0]).toMatchObject({ room_name: 'Atlas', mine: true });
    expect(res.body[1].room_name).toBe('Summit');
    expect(res.body[0]).not.toHaveProperty('user_id');
  });

  it('AC-RMUAPB-12: rejects a missing or unknown scope with 400', async () => {
    for (const qs of ['', '?scope=', '?scope=all', '?scope=Upcoming']) {
      const res = await list(qs);
      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(/scope/);
    }
  });
});

describe('DELETE /api/bookings/:id', () => {
  it('AC-CAUB-03: DELETE own future booking returns 204 and removes it', async () => {
    const id = addBooking(1, 'Future', '2026-12-03', '09:00', '10:00');
    const res = await del(id);
    expect(res.status).toBe(204);
    expect(res.text).toBe('');
    expect(exists(id)).toBe(false);
    expect((await list('?scope=upcoming')).body).toEqual([]);
  });

  it('AC-CAUB-04: DELETE unknown id returns 404', async () => {
    for (const id of ['999', 'abc', '0', '-1']) {
      const res = await del(id);
      expect(res.status).toBe(404);
      expect(res.body).toEqual({ error: 'Booking not found' });
    }
  });

  it("AC-CAUB-05: DELETE someone else's booking returns 403 and keeps it", async () => {
    const id = addBooking(1, 'Theirs', '2026-12-03', '09:00', '10:00', 2);
    const res = await del(id);
    expect(res.status).toBe(403);
    expect(exists(id)).toBe(true);
  });

  it('AC-CAUB-06: DELETE ended booking returns 409', async () => {
    const id = addBooking(1, 'Ended', '2026-12-01', '08:00', '09:00');
    const res = await del(id);
    expect(res.status).toBe(409);
    expect(exists(id)).toBe(true);
  });

  it('AC-CAUB-07: DELETE in-progress booking returns 204', async () => {
    const id = addBooking(1, 'Running', '2026-12-01', '10:00', '11:00');
    const res = await del(id);
    expect(res.status).toBe(204);
    expect(exists(id)).toBe(false);
  });
});
