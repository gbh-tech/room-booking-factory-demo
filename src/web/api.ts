import type { BookingView, Health, Room } from '../shared/types.ts';

/**
 * Same-origin API helpers.
 *
 * Screens take the current time only from getServerNow(), never from the browser clock,
 * so the server's APP_NOW applies everywhere.
 */
export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  const res = await fetch(`/api${path}`, {
    method,
    headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const data: unknown = await res.json().catch(() => null);
  if (!res.ok) {
    const message = (data as { error?: string } | null)?.error ?? res.statusText;
    throw new ApiError(res.status, message);
  }
  return data as T;
}

export function apiGet<T>(path: string, query?: Record<string, string | number | undefined>): Promise<T> {
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(query ?? {})) if (v !== undefined) qs.set(k, String(v));
  const suffix = qs.size > 0 ? `?${qs}` : '';
  return request<T>('GET', `${path}${suffix}`);
}

export function apiSend<T>(method: string, path: string, body?: unknown): Promise<T> {
  return request<T>(method, path, body);
}

export const getRooms = () => apiGet<Room[]>('/rooms');

export const getBookings = (date: string, roomId?: number) =>
  apiGet<BookingView[]>('/bookings', { date, room_id: roomId });

/** The server's current time (local, no offset), parsed as local time. */
export async function getServerNow(): Promise<Date> {
  const { now } = await apiGet<Health>('/health');
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?/.exec(now);
  if (!m) throw new ApiError(500, `Invalid server time: ${now}`);
  const [y, mo, d, h, mi, s] = m.slice(1).map((v) => Number(v ?? 0));
  return new Date(y, mo - 1, d, h, mi, s);
}
