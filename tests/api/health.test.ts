import request from 'supertest';
import { afterEach, describe, expect, it } from 'vitest';
import { createApp } from '../../src/server/app.ts';
import { openDb } from '../../src/server/db.ts';

afterEach(() => {
  delete process.env.APP_NOW;
});

describe('GET /api/health', () => {
  it('AC-RATTAL-02: health returns 200', async () => {
    const res = await request(createApp(openDb(':memory:'))).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
  });

  it('AC-RATTAL-05: health reports now', async () => {
    process.env.APP_NOW = '2026-12-01T10:40';
    const res = await request(createApp(openDb(':memory:'))).get('/api/health');
    expect(res.body).toEqual({ status: 'ok', now: '2026-12-01T10:40:00' });
  });

  it('returns a JSON 404 for unknown api paths', async () => {
    const res = await request(createApp(openDb(':memory:'))).get('/api/nope');
    expect(res.status).toBe(404);
    expect(res.body.error).toBeTruthy();
  });
});
