import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError, apiGet, getServerNow } from '../../src/web/api.ts';

afterEach(() => vi.unstubAllGlobals());

const stubFetch = (status: number, body: unknown) => {
  const fn = vi.fn(async () => new Response(JSON.stringify(body), { status }));
  vi.stubGlobal('fetch', fn);
  return fn;
};

describe('api', () => {
  it('AC-RATTAL-05: getServerNow reads health now', async () => {
    const fn = stubFetch(200, { status: 'ok', now: '2026-12-01T10:40:00' });
    const d = await getServerNow();
    expect(fn).toHaveBeenCalledWith('/api/health', expect.anything());
    expect([d.getFullYear(), d.getMonth(), d.getDate(), d.getHours(), d.getMinutes()]).toEqual([2026, 11, 1, 10, 40]);
  });

  it('throws ApiError with the server message on non-2xx', async () => {
    const fn = stubFetch(400, { error: 'Invalid date' });
    await expect(apiGet('/bookings', { date: 'x', room_id: undefined })).rejects.toMatchObject({
      status: 400,
      message: 'Invalid date',
    });
    expect(fn).toHaveBeenCalledWith('/api/bookings?date=x', expect.anything());
    expect(new ApiError(404, 'x')).toBeInstanceOf(Error);
  });
});
