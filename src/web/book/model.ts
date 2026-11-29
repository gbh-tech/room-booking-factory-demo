import type { Room } from '../../shared/types.ts';

export interface BookForm {
  roomId: number;
  date: string;
  start: string;
  end: string;
  attendees: number;
}

const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export function addMinutes(time: string, minutes: number): string {
  const total = Number(time.slice(0, 2)) * 60 + Number(time.slice(3)) + minutes;
  const h = Math.floor(total / 60);
  const m = total % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

/** '09:00' -> '9:00'. */
export function formatTime(time: string): string {
  return time.replace(/^0/, '');
}

export function formFromQuery(params: URLSearchParams, rooms: Room[], today: string): BookForm {
  const wanted = Number(params.get('room'));
  const room = rooms.find((r) => r.id === wanted) ?? rooms[0];
  const date = params.get('date') ?? '';
  const start = params.get('start') ?? '';
  const validStart = TIME_RE.test(start) && addMinutes(start, 60) <= '23:59' ? start : '';
  return {
    roomId: room?.id ?? 0,
    date: DATE_RE.test(date) ? date : today,
    start: validStart,
    end: validStart ? addMinutes(validStart, 60) : '',
    attendees: 1,
  };
}

function listNames(names: string[]): string {
  return names.length === 1 ? names[0] : `${names.slice(0, -1).join(', ')} or ${names[names.length - 1]}`;
}

export function conflictText(
  roomName: string,
  conflict: { title: string; start_time: string; end_time: string },
  freeRooms: { name: string }[],
): { title: string; body: string } {
  const title = `${roomName} is already booked ${formatTime(conflict.start_time)}–${formatTime(conflict.end_time)}`;
  const lead = `“${conflict.title}” overlaps this time.`;
  if (freeRooms.length === 0) {
    return { title, body: `${lead} Pick another time; no other room with enough space is free then.` };
  }
  const verb = freeRooms.length === 1 ? 'which is free' : 'which are free';
  return { title, body: `${lead} Pick another time, or try ${listNames(freeRooms.map((r) => r.name))}, ${verb}.` };
}
