// Single config module: current user, clock, booking hours, paths and port.
export const CURRENT_USER_ID = 1;
export const OPEN_TIME = '08:00';
export const CLOSE_TIME = '18:00';
export const SLOT_MINUTES = 15;

export const DB_PATH = process.env.DB_PATH ?? 'data/rooms.db';
export const PORT = Number(process.env.PORT ?? 3001);

const APP_NOW_RE = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?$/;

/** Current time; APP_NOW (local ISO date-time such as 2026-12-01T10:40) overrides the clock. */
export function now(): Date {
  const raw = process.env.APP_NOW;
  if (raw === undefined || raw === '') return new Date();
  const m = APP_NOW_RE.exec(raw);
  const bad = new Error(`APP_NOW is invalid: "${raw}" (expected local ISO date-time like 2026-12-01T10:40)`);
  if (!m) throw bad;
  const [y, mo, d, h, mi, s] = m.slice(1).map((v) => Number(v ?? 0));
  const date = new Date(y, mo - 1, d, h, mi, s);
  if (
    date.getFullYear() !== y || date.getMonth() !== mo - 1 || date.getDate() !== d ||
    date.getHours() !== h || date.getMinutes() !== mi
  ) {
    throw bad;
  }
  return date;
}

const pad = (n: number) => String(n).padStart(2, '0');

export function toDateString(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function toTimeString(d: Date): string {
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function toLocalIso(d: Date): string {
  return `${toDateString(d)}T${toTimeString(d)}:${pad(d.getSeconds())}`;
}
