import type { BookingView } from '../../shared/types.ts';

export type Tab = 'upcoming' | 'past';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const pad = (n: number) => String(n).padStart(2, '0');

function parts(date: string): [number, number, number] {
  const [y, m, d] = date.split('-').map(Number);
  return [y, m, d];
}

const ymd = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

export function parseTab(params: URLSearchParams): Tab {
  return params.get('tab') === 'past' ? 'past' : 'upcoming';
}

/** '09:30' -> '9:30' */
export function formatTime(t: string): string {
  return t.replace(/^0/, '');
}

export function timeRange(b: Pick<BookingView, 'start_time' | 'end_time'>): string {
  return `${formatTime(b.start_time)}–${formatTime(b.end_time)}`;
}

export function monthShort(date: string): string {
  return MONTHS[parts(date)[1] - 1];
}

export function dayOfMonth(date: string): string {
  return String(parts(date)[2]);
}

function shortDate(date: string): string {
  const [y, m, d] = parts(date);
  return `${WEEKDAYS[new Date(y, m - 1, d).getDay()]} ${d} ${MONTHS[m - 1]}`;
}

export function dayLabel(date: string, now: Date): string {
  if (date === ymd(now)) return 'today';
  const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  if (date === ymd(next)) return 'tomorrow';
  return shortDate(date);
}

export function peopleLabel(n: number): string {
  return n === 1 ? '1 person' : `${n} people`;
}

/** Minutes until the start when 0 < N <= 30, otherwise null. */
export function startsInMinutes(b: Pick<BookingView, 'date' | 'start_time'>, now: Date): number | null {
  const [y, m, d] = parts(b.date);
  const [h, mi] = b.start_time.split(':').map(Number);
  const start = new Date(y, m - 1, d, h, mi);
  const n = Math.round((start.getTime() - now.getTime()) / 60000);
  return n > 0 && n <= 30 ? n : null;
}

export function cancelLabel(b: BookingView, _now: Date): string {
  return `Cancel booking: ${b.title}, ${shortDate(b.date)}, ${formatTime(b.start_time)}`;
}

export function bannerText(b: BookingView, now: Date): string {
  return `Booked: ${b.title} in ${b.room_name}, ${dayLabel(b.date, now)} ${timeRange(b)}.`;
}

export function escapeHtml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

export function rowHtml(b: BookingView, scope: Tab, now: Date): string {
  const starts = scope === 'upcoming' ? startsInMinutes(b, now) : null;
  const tag = starts === null ? '' : `<span class="mb-tag">Starts in ${starts} min</span>`;
  const cancel = scope === 'upcoming'
    ? `<button type="button" class="mb-cancel" data-id="${b.id}" aria-label="${escapeHtml(cancelLabel(b, now))}">Cancel booking</button>`
    : '';
  return `<li class="mb-row" data-id="${b.id}">
    <div class="mb-date"><div class="mb-month">${monthShort(b.date)}</div><div class="mb-day">${dayOfMonth(b.date)}</div></div>
    <div class="mb-info">
      <div class="mb-title">${escapeHtml(b.title)}</div>
      <div class="mb-meta">${timeRange(b)} · ${escapeHtml(b.room_name)} · ${peopleLabel(b.attendees)}</div>
    </div>${tag}${cancel}
  </li>`;
}

export function emptyHtml(scope: Tab): string {
  return scope === 'upcoming'
    ? `<li class="mb-empty">No upcoming bookings. <a href="#/book">Book a room</a></li>`
    : `<li class="mb-empty">No past bookings.</li>`;
}
