import request from 'supertest';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '../../src/server/app.ts';
import { openDb } from '../../src/server/db.ts';
import { seedDatabase } from '../../src/server/seed.ts';

afterEach(() => {
  vi.unstubAllEnvs();
});

async function getStatus(extra?: (db: ReturnType<typeof openDb>) => void) {
  vi.stubEnv('APP_NOW', '2026-12-01T10:40');
  const db = openDb(':memory:');
  seedDatabase(db, new Date(2026, 11, 1));
  extra?.(db);
  return request(createApp(db)).get('/api/rooms/status');
}

describe('GET /api/rooms/status', () => {
  it('AC-CRS-08 returns each seeded room with status at APP_NOW', async () => {
    const res = await getStatus();
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(6);
    const by = Object.fromEntries(res.body.map((r: { name: string }) => [r.name, r]));
    expect(by.Harbor).toMatchObject({ free: true, until: '13:00', next: { title: 'Interview', start_time: '13:00' } });
    expect(by.Atlas).toMatchObject({ free: false, until: '12:30' });
    expect(by.Lighthouse).toMatchObject({ free: false, until: '13:00' });
    expect(by.Orchard).toMatchObject({ free: true, until: 'end of day', next: null });
    expect(by.Atlas.equipment).toEqual(['TV screen', 'Whiteboard']);
  });

  it('ignores bookings on other seeded days', async () => {
    const res = await getStatus();
    const summit = res.body.find((r: { name: string }) => r.name === 'Summit');
    expect(summit).toMatchObject({ free: true, until: '14:30', next: { title: 'All-hands prep', start_time: '14:30' } });
  });

  it('AC-CRS-08 ignores a booking on another day even when it overlaps now', async () => {
    const res = await getStatus((db) => {
      for (const date of ['2026-11-30', '2026-12-02']) {
        db.prepare(
          `INSERT INTO bookings (room_id, title, date, start_time, end_time, attendees, notes, user_id, created_at)
           VALUES (5, 'Other day', ?, '10:00', '11:00', 1, NULL, 1, '2026-11-01T00:00:00')`,
        ).run(date);
      }
    });
    const orchard = res.body.find((r: { name: string }) => r.name === 'Orchard');
    expect(orchard).toMatchObject({ free: true, until: 'end of day', next: null });
  });
});
