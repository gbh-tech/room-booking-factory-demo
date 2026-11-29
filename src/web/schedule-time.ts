// Pure time and position maths for the Schedule screen. No DOM, no process, no clock.
// DAY_START, DAY_END and SLOT_MINUTES mirror OPEN_TIME, CLOSE_TIME and SLOT_MINUTES in
// src/server/config.ts, which cannot be imported here because it reads process.env.
export const DAY_START = '08:00';
export const DAY_END = '18:00';
export const SLOT_MINUTES = 15;

export function toMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
}

const START = toMinutes(DAY_START);
const SPAN = toMinutes(DAY_END) - START;

const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));

/** Percent of the day (0 at 08:00, 100 at 18:00), clamped to 0..100. */
export function offsetPercent(time: string): number {
  return clamp(((toMinutes(time) - START) / SPAN) * 100, 0, 100);
}

export function blockPosition(start: string, end: string): { left: number; width: number } {
  const left = offsetPercent(start);
  return { left, width: offsetPercent(end) - left };
}

/** Percent for the current-time line, or null outside the day. */
export function nowPercent(time: string): number | null {
  const minutes = toMinutes(time);
  if (minutes < START || minutes > START + SPAN) return null;
  return ((minutes - START) / SPAN) * 100;
}

function pad(n: number): string {
  return String(n).padStart(2, '0');
}

/** 'HH:MM' for a fraction across the day, rounded down to SLOT_MINUTES, 08:00..17:45. */
export function timeAtFraction(fraction: number): string {
  const raw = START + fraction * SPAN + 1e-6;
  const snapped = Math.floor(raw / SLOT_MINUTES) * SLOT_MINUTES;
  const minutes = clamp(snapped, START, START + SPAN - SLOT_MINUTES);
  return `${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}`;
}

/** '09:00' becomes '9:00'. */
export function formatClock(hhmm: string): string {
  const [h, m] = hhmm.split(':');
  return `${Number(h)}:${m}`;
}

export function isValidDate(s: string): boolean {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
  if (!m) return false;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const date = new Date(Date.UTC(y, mo - 1, d));
  return date.getUTCFullYear() === y && date.getUTCMonth() === mo - 1 && date.getUTCDate() === d;
}

export function addDays(date: string, n: number): string {
  const [y, mo, d] = date.split('-').map(Number);
  const next = new Date(Date.UTC(y, mo - 1, d + n));
  return `${next.getUTCFullYear()}-${pad(next.getUTCMonth() + 1)}-${pad(next.getUTCDate())}`;
}

/** 'Tuesday, Dec 1' */
export function formatDayLabel(date: string): string {
  const [y, mo, d] = date.split('-').map(Number);
  return new Intl.DateTimeFormat('en-US', {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(Date.UTC(y, mo - 1, d)));
}

/** Local date parts of the server time, as YYYY-MM-DD. */
export function toDateString(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** Local time parts of the server time, as HH:MM. */
export function toTimeString(d: Date): string {
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
