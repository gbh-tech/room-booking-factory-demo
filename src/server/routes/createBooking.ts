import { Router } from 'express';
import type { ConflictBody } from '../../shared/booking-create.ts';
import type { BookingView, Room } from '../../shared/types.ts';
import { CURRENT_USER_ID, now, toDateString, toLocalIso } from '../config.ts';
import type { Db } from '../db.ts';
import { validateBooking } from '../services/booking-validation.ts';
import { findConflict, findFreeRooms } from '../services/overlap.ts';

interface RoomRow {
  id: number;
  name: string;
  floor: number;
  capacity: number;
  equipment: string;
}

interface DayRow {
  id: number;
  room_id: number;
  title: string;
  start_time: string;
  end_time: string;
}

export function createCreateBookingRouter(db: Db): Router {
  const router = Router();
  router.post('/', (req, res) => {
    const rows = db.prepare('SELECT id, name, floor, capacity, equipment FROM rooms ORDER BY id').all() as unknown as RoomRow[];
    const rooms: Room[] = rows.map((r) => ({ ...r, equipment: JSON.parse(r.equipment) as string[] }));
    const checked = validateBooking(req.body, { rooms, today: toDateString(now()) });
    if (!checked.ok) {
      res.status(400).json({ error: 'Invalid booking', fields: checked.fields });
      return;
    }
    const v = checked.value;
    const notes = v.notes?.trim() ? v.notes.trim() : null;

    db.exec('BEGIN IMMEDIATE');
    try {
      const day = db
        .prepare('SELECT id, room_id, title, start_time, end_time FROM bookings WHERE date = ?')
        .all(v.date) as unknown as DayRow[];
      const conflict = findConflict(day.filter((b) => b.room_id === v.room_id), v);
      if (conflict) {
        db.exec('ROLLBACK');
        const body: ConflictBody = {
          error: 'Room already booked',
          conflict: { id: conflict.id, title: conflict.title, start_time: conflict.start_time, end_time: conflict.end_time },
          free_rooms: findFreeRooms(rooms, day, v, v.attendees, v.room_id),
        };
        res.status(409).json(body);
        return;
      }
      const info = db
        .prepare(
          `INSERT INTO bookings (room_id, title, date, start_time, end_time, attendees, notes, user_id, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        )
        .run(v.room_id, v.title, v.date, v.start_time, v.end_time, v.attendees, notes, CURRENT_USER_ID, toLocalIso(now()));
      db.exec('COMMIT');
      const room = rooms.find((r) => r.id === v.room_id) as Room;
      const out: BookingView = {
        id: Number(info.lastInsertRowid),
        room_id: v.room_id,
        room_name: room.name,
        title: v.title,
        date: v.date,
        start_time: v.start_time,
        end_time: v.end_time,
        attendees: v.attendees,
        notes,
        mine: true,
      };
      res.status(201).json(out);
    } catch (err) {
      if (db.isTransaction) db.exec('ROLLBACK');
      throw err;
    }
  });
  return router;
}
