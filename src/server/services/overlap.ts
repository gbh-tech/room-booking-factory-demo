// Pure time-slot logic shared by the API and the web bundle. Keep this file free of imports.

export interface Slot {
  start_time: string;
  end_time: string;
}

/** True when the two 'HH:MM' slots share time; slots that only touch do not overlap. */
export function overlaps(a: Slot, b: Slot): boolean {
  return a.start_time < b.end_time && b.start_time < a.end_time;
}

/** The overlapping booking with the earliest start, or null. */
export function findConflict<B extends Slot>(bookings: B[], slot: Slot): B | null {
  let found: B | null = null;
  for (const b of bookings) {
    if (overlaps(b, slot) && (found === null || b.start_time < found.start_time)) found = b;
  }
  return found;
}

/** Rooms (in input order) that fit `attendees`, are free for `slot` that day and are not `excludeRoomId`. */
export function findFreeRooms<R extends { id: number; capacity: number }>(
  rooms: R[],
  dayBookings: (Slot & { room_id: number })[],
  slot: Slot,
  attendees: number,
  excludeRoomId: number,
): R[] {
  return rooms.filter(
    (r) =>
      r.id !== excludeRoomId &&
      r.capacity >= attendees &&
      !dayBookings.some((b) => b.room_id === r.id && overlaps(b, slot)),
  );
}
