// Pure text for the Schedule booking details dialog. No DOM.
import { formatClock, formatDayLabel } from '../schedule-time.ts';
import type { BookingView } from '../../shared/types.ts';

function range(b: BookingView): string {
  return `${formatClock(b.start_time)}–${formatClock(b.end_time)}`;
}

export function blockLabel(b: BookingView): string {
  return `${b.title}, ${range(b)}`;
}

export function detailRows(b: BookingView): { label: string; value: string }[] {
  const notes = b.notes?.trim();
  return [
    { label: 'Room', value: b.room_name },
    { label: 'Date', value: formatDayLabel(b.date) },
    { label: 'Time', value: range(b) },
    { label: 'Attendees', value: b.attendees === 1 ? '1 person' : `${b.attendees} people` },
    { label: 'Notes', value: notes ? notes : 'No notes' },
  ];
}
