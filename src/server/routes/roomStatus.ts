import { Router } from 'express';
import type { RoomStatus } from '../../shared/room-status.ts';
import { now, toDateString, toTimeString } from '../config.ts';
import type { Db } from '../db.ts';
import { roomStatus } from '../services/roomStatus.ts';

interface RoomRow {
  id: number;
  name: string;
  floor: number;
  capacity: number;
  equipment: string;
}

interface BookingRow {
  room_id: number;
  title: string;
  start_time: string;
  end_time: string;
}

export function createRoomStatusRouter(db: Db): Router {
  const router = Router();
  router.get('/', (_req, res) => {
    const current = now();
    const rows = db.prepare('SELECT id, name, floor, capacity, equipment FROM rooms ORDER BY id').all() as unknown as RoomRow[];
    const bookings = db
      .prepare('SELECT room_id, title, start_time, end_time FROM bookings WHERE date = ?')
      .all(toDateString(current)) as unknown as BookingRow[];
    const nowTime = toTimeString(current);
    const out: RoomStatus[] = rows.map((r) => ({
      ...r,
      equipment: JSON.parse(r.equipment) as string[],
      ...roomStatus(
        bookings.filter((b) => b.room_id === r.id),
        nowTime,
      ),
    }));
    res.json(out);
  });
  return router;
}
