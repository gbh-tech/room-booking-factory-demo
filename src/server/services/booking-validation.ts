import type { BookingField, CreateBookingInput } from '../../shared/booking-create.ts';
import type { Room } from '../../shared/types.ts';
import { CLOSE_TIME, OPEN_TIME, SLOT_MINUTES } from '../config.ts';

export type ValidationResult =
  | { ok: true; value: CreateBookingInput }
  | { ok: false; fields: Partial<Record<BookingField, string>> };

function isRealDate(s: string): boolean {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
  if (!m) return false;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const dt = new Date(Date.UTC(y, mo - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === mo - 1 && dt.getUTCDate() === d;
}

function isTime(s: unknown): s is string {
  return typeof s === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(s);
}

export function validateBooking(body: unknown, ctx: { rooms: Room[]; today: string }): ValidationResult {
  const b = (typeof body === 'object' && body !== null ? body : {}) as Record<string, unknown>;
  const fields: Partial<Record<BookingField, string>> = {};

  const title = typeof b.title === 'string' ? b.title.trim() : '';
  if (title === '') fields.title = 'Enter a meeting title';

  const room = typeof b.room_id === 'number' ? ctx.rooms.find((r) => r.id === b.room_id) : undefined;
  if (!room) fields.room_id = 'Choose a room from the list';

  if (typeof b.date !== 'string' || !isRealDate(b.date)) fields.date = 'Enter a real date as YYYY-MM-DD';
  else if (b.date < ctx.today) fields.date = 'Choose today or a later date';

  const stepOk = (t: string) => Number(t.slice(3)) % SLOT_MINUTES === 0;
  if (!isTime(b.start_time)) fields.start_time = 'Enter a start time as HH:MM';
  else if (b.start_time < OPEN_TIME) fields.start_time = `Start no earlier than ${OPEN_TIME}`;
  else if (!stepOk(b.start_time)) fields.start_time = `Start on a ${SLOT_MINUTES}-minute step`;

  if (!isTime(b.end_time)) fields.end_time = 'Enter an end time as HH:MM';
  else if (b.end_time > CLOSE_TIME) fields.end_time = `End no later than ${CLOSE_TIME}`;
  else if (!stepOk(b.end_time)) fields.end_time = `End on a ${SLOT_MINUTES}-minute step`;
  else if (isTime(b.start_time) && b.end_time <= b.start_time) fields.end_time = 'End must be after the start';

  const n = b.attendees;
  if (typeof n !== 'number' || !Number.isInteger(n) || n < 1) fields.attendees = 'Enter at least 1 person';
  else if (room && n > room.capacity) fields.attendees = `${room.name} holds ${room.capacity} people`;

  if (b.notes !== undefined && b.notes !== null && typeof b.notes !== 'string') fields.notes = 'Notes must be text';

  if (Object.keys(fields).length > 0) return { ok: false, fields };
  return {
    ok: true,
    value: {
      room_id: b.room_id as number,
      title,
      date: b.date as string,
      start_time: b.start_time as string,
      end_time: b.end_time as string,
      attendees: n as number,
      notes: (b.notes as string | null | undefined) ?? null,
    },
  };
}
