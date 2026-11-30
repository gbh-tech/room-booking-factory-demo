// Pure maths and labels for the Today strip on a room card. No DOM, no clock.
import type { BookingView } from '../../shared/types.ts';
import { DAY_END, DAY_START, toMinutes } from '../schedule-time.ts';

const START = toMinutes(DAY_START);
const SPAN = toMinutes(DAY_END) - START;

const clamp = (n: number) => Math.min(100, Math.max(0, n));

/** Left edge and width of a booking block, in percent of the day. */
export function stripSegment(start: string, end: string): { left: number; width: number } {
  const left = clamp(((toMinutes(start) - START) / SPAN) * 100);
  const right = clamp(((toMinutes(end) - START) / SPAN) * 100);
  return { left, width: Math.max(0, right - left) };
}

/** Percent position of the time marker, or null before the day starts or after it ends. */
export function stripNow(time: string): number | null {
  const minutes = toMinutes(time);
  if (minutes < START || minutes > START + SPAN) return null;
  return ((minutes - START) / SPAN) * 100;
}

/** Bookings sorted by start, with overlapping or touching ones joined. */
export function busyRanges(
  bookings: Pick<BookingView, 'start_time' | 'end_time'>[],
): { start: string; end: string }[] {
  const sorted = [...bookings].sort((a, b) => toMinutes(a.start_time) - toMinutes(b.start_time));
  const out: { start: string; end: string }[] = [];
  for (const b of sorted) {
    const last = out[out.length - 1];
    if (last && toMinutes(b.start_time) <= toMinutes(last.end)) {
      if (toMinutes(b.end_time) > toMinutes(last.end)) last.end = b.end_time;
    } else {
      out.push({ start: b.start_time, end: b.end_time });
    }
  }
  return out;
}

export function stripLabel(bookings: Pick<BookingView, 'start_time' | 'end_time'>[]): string {
  const ranges = busyRanges(bookings);
  if (ranges.length === 0) return 'Today: Free all day';
  return `Today: Busy ${ranges.map((r) => `${r.start}–${r.end}`).join(', ')}`;
}
