import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../../src/server/app.ts';
import { openDb } from '../../src/server/db.ts';
import { seedDatabase } from '../../src/server/seed.ts';

describe('GET /api/rooms', () => {
  it('AC-RAR-01: returns every seeded room', async () => {
    const db = openDb(':memory:');
    seedDatabase(db, new Date(2026, 11, 1));
    const res = await request(createApp(db)).get('/api/rooms');
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(6);
    expect(res.body[0]).toEqual({ id: 1, name: 'Atlas', floor: 2, capacity: 8, equipment: ['TV screen', 'Whiteboard'] });
  });

  it('AC-RAR-02: returns empty list', async () => {
    const res = await request(createApp(openDb(':memory:'))).get('/api/rooms');
    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });
});
