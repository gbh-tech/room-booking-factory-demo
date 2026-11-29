import { END_OF_DAY } from '../../shared/room-status.ts';

export interface DayBooking {
  title: string;
  start_time: string;
  end_time: string;
}

export interface StatusResult {
  free: boolean;
  until: string;
  next: { title: string; start_time: string } | null;
}

/** Pure status of one room at nowTime ('HH:MM'). Bookings cover [start, end); back-to-back bookings merge. */
export function roomStatus(bookings: DayBooking[], nowTime: string): StatusResult {
  const sorted = [...bookings].sort((a, b) => a.start_time.localeCompare(b.start_time));
  const upcoming = sorted.find((b) => b.start_time > nowTime);
  const next = upcoming ? { title: upcoming.title, start_time: upcoming.start_time } : null;

  const current = sorted.find((b) => b.start_time <= nowTime && nowTime < b.end_time);
  if (!current) return { free: true, until: upcoming ? upcoming.start_time : END_OF_DAY, next };

  let until = current.end_time;
  for (const b of sorted) {
    if (b.start_time > nowTime && b.start_time <= until && b.end_time > until) until = b.end_time;
  }
  return { free: false, until, next };
}
