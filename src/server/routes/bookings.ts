import { Router } from 'express';
import type { BookingView } from '../../shared/types.ts';
import { CURRENT_USER_ID } from '../config.ts';
import type { Db } from '../db.ts';

type Row = Omit<BookingView, 'mine'> & { user_id: number };

function isRealDate(s: string): boolean {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
  if (!m) return false;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const dt = new Date(Date.UTC(y, mo - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === mo - 1 && dt.getUTCDate() === d;
}

export function createBookingsRouter(db: Db): Router {
  const router = Router();
  router.get('/', (req, res) => {
    const date = req.query.date;
    const roomId = req.query.room_id;
    if (typeof date !== 'string' || !isRealDate(date)) {
      res.status(400).json({ error: 'Invalid date: expected a real YYYY-MM-DD date' });
      return;
    }
    if (roomId !== undefined && (typeof roomId !== 'string' || !/^[1-9]\d*$/.test(roomId))) {
      res.status(400).json({ error: 'Invalid room_id: expected a positive integer' });
      return;
    }
    let sql = `SELECT b.id, b.room_id, r.name AS room_name, b.title, b.date, b.start_time, b.end_time,
                      b.attendees, b.notes, b.user_id
               FROM bookings b JOIN rooms r ON r.id = b.room_id WHERE b.date = ?`;
    const args: (string | number)[] = [date];
    if (roomId !== undefined) {
      sql += ' AND b.room_id = ?';
      args.push(Number(roomId));
    }
    sql += ' ORDER BY b.start_time, r.name';
    const rows = db.prepare(sql).all(...args) as unknown as Row[];
    const out: BookingView[] = rows.map(({ user_id, ...rest }) => ({ ...rest, mine: user_id === CURRENT_USER_ID }));
    res.json(out);
  });
  return router;
}
