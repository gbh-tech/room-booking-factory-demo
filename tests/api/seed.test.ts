import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../../src/server/app.ts';
import { type Db, openDb } from '../../src/server/db.ts';
import { seedDatabase } from '../../src/server/seed.ts';
import type { BookingView, Room } from '../../src/shared/types.ts';

const TODAY = new Date(2026, 11, 1);
const DAYS = ['2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04'];

let db: Db;
const bookingsOn = async (date: string) =>
  (await request(createApp(db)).get(`/api/bookings?date=${date}`)).body as BookingView[];
const toMin = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3));

beforeEach(() => {
  db = openDb(':memory:');
  seedDatabase(db, TODAY);
});

describe('seed', () => {
  it('AC-LDD-01: seeds the six rooms', async () => {
    const rooms: Room[] = (await request(createApp(db)).get('/api/rooms')).body;
    expect(rooms.map((r) => [r.name, r.floor, r.capacity, r.equipment])).toEqual([
      ['Atlas', 2, 8, ['TV screen', 'Whiteboard']],
      ['Harbor', 2, 4, ['Phone', 'Whiteboard']],
      ['Summit', 3, 12, ['Video call', 'TV screen']],
      ['Cove', 1, 2, ['Phone']],
      ['Orchard', 3, 6, ['Whiteboard']],
      ['Lighthouse', 4, 20, ['Video call', 'Projector', 'Catering']],
    ]);
  });

  it('AC-LDD-02: dates are relative to today', () => {
    const dates = db.prepare('SELECT DISTINCT date FROM bookings ORDER BY date').all().map((r) => r.date);
    expect(dates).toEqual(DAYS);
  });

  it('AC-LDD-03: today matches the schedule mockup', async () => {
    const today = await bookingsOn('2026-12-01');
    expect(today).toHaveLength(12);
    const rows = today.map((b) => `${b.room_name}|${b.title}|${b.start_time}-${b.end_time}`).sort();
    expect(rows).toEqual(
      [
        'Atlas|Standup|09:00-09:30',
        'Atlas|Design crit|10:00-11:00',
        'Atlas|Sprint review|11:00-12:30',
        'Harbor|1:1 Ana / Luis|08:30-09:00',
        'Harbor|Interview|13:00-14:00',
        'Summit|Client call|09:00-10:00',
        'Summit|All-hands prep|14:30-16:00',
        'Cove|Focus time|10:00-10:45',
        'Cove|Phone screen|15:00-15:30',
        'Lighthouse|Quarterly planning|08:00-12:00',
        'Lighthouse|Board sync|12:00-13:00',
        'Lighthouse|Training|15:00-17:00',
      ].sort(),
    );
  });

  it('AC-LDD-04: current user owns bookings each day including Sprint planning', async () => {
    const days = await Promise.all(DAYS.map(bookingsOn));
    const mine = days.map((d) => d.filter((b) => b.mine));
    expect(mine[0].map((b) => b.title).sort()).toEqual(['Design crit', 'Phone screen']);
    for (const m of mine.slice(0, 4)) expect(m.length).toBeGreaterThanOrEqual(1);
    const sprint = mine.slice(1).flat().find((b) => b.title === 'Sprint planning');
    expect(sprint).toMatchObject({ room_name: 'Lighthouse', start_time: '09:30', end_time: '11:00', attendees: 14 });
  });

  it('AC-LDD-05: seeding twice resets data', () => {
    const count = (t: string) => Number((db.prepare(`SELECT COUNT(*) AS n FROM ${t}`).get() as { n: number }).n);
    const [rooms, bookings] = [count('rooms'), count('bookings')];
    db.prepare(
      `INSERT INTO bookings (room_id, title, date, start_time, end_time, attendees, notes, user_id, created_at)
       VALUES (5, 'Extra', '2026-12-01', '09:00', '10:00', 2, NULL, 1, '2026-12-01T08:00:00')`,
    ).run();
    expect(count('bookings')).toBe(bookings + 1);
    seedDatabase(db, TODAY);
    expect([count('rooms'), count('bookings')]).toEqual([rooms, bookings]);
    expect(db.prepare("SELECT 1 FROM bookings WHERE title = 'Extra'").get()).toBeUndefined();
  });

  it('AC-LDD-06: bookings respect hours and do not overlap', async () => {
    for (const date of DAYS) {
      const list = await bookingsOn(date);
      for (const b of list) {
        expect(toMin(b.start_time)).toBeGreaterThanOrEqual(8 * 60);
        expect(toMin(b.end_time)).toBeLessThanOrEqual(18 * 60);
        expect(toMin(b.start_time) % 15).toBe(0);
        expect(toMin(b.end_time) % 15).toBe(0);
        expect(toMin(b.start_time)).toBeLessThan(toMin(b.end_time));
      }
      for (const a of list) {
        for (const b of list) {
          if (a.id >= b.id || a.room_id !== b.room_id) continue;
          const overlap = toMin(a.start_time) < toMin(b.end_time) && toMin(b.start_time) < toMin(a.end_time);
          expect(overlap, `${date} ${a.title} vs ${b.title}`).toBe(false);
        }
      }
    }
  });

  it('AC-LDD-07: Summit is free 12:30-13:30 today', async () => {
    const summit = (await bookingsOn('2026-12-01')).filter((b) => b.room_name === 'Summit');
    expect(summit.length).toBeGreaterThan(0);
    for (const b of summit) {
      expect(toMin(b.start_time) < 13 * 60 + 30 && 12 * 60 + 30 < toMin(b.end_time)).toBe(false);
    }
  });
});
