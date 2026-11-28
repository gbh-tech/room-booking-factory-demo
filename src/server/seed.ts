import { DB_PATH, now, toDateString, toLocalIso } from './config.ts';
import { type Db, openDb } from './db.ts';
import { SEED_BOOKINGS, SEED_ROOMS } from './seed-data.ts';

/** Replaces all rooms and bookings with the demo set, dated relative to `today` (local calendar days). */
export function seedDatabase(db: Db, today: Date): { rooms: number; bookings: number } {
  const createdAt = toLocalIso(now());
  const roomIds = new Map(SEED_ROOMS.map((r) => [r.name, r.id]));
  let bookings = 0;
  db.exec('BEGIN');
  try {
    db.exec('DELETE FROM bookings');
    db.exec('DELETE FROM rooms');
    const insertRoom = db.prepare('INSERT INTO rooms (id, name, floor, capacity, equipment) VALUES (?, ?, ?, ?, ?)');
    for (const r of SEED_ROOMS) insertRoom.run(r.id, r.name, r.floor, r.capacity, JSON.stringify(r.equipment));
    const insertBooking = db.prepare(
      `INSERT INTO bookings (room_id, title, date, start_time, end_time, attendees, notes, user_id, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    );
    for (const b of SEED_BOOKINGS) {
      for (const offset of b.days) {
        const day = new Date(today.getFullYear(), today.getMonth(), today.getDate() + offset);
        insertBooking.run(roomIds.get(b.room)!, b.title, toDateString(day), b.start, b.end, b.attendees, b.notes, b.user_id, createdAt);
        bookings++;
      }
    }
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
  return { rooms: SEED_ROOMS.length, bookings };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const db = openDb(DB_PATH);
  const { rooms, bookings } = seedDatabase(db, now());
  console.log(`Seeded ${rooms} rooms and ${bookings} bookings into ${DB_PATH}`);
}
