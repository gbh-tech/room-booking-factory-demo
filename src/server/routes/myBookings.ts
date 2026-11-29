import { Router } from 'express';
import type { BookingView } from '../../shared/types.ts';
import { CURRENT_USER_ID, now, toDateString, toTimeString } from '../config.ts';
import type { Db } from '../db.ts';

type Row = Omit<BookingView, 'mine'> & { user_id: number };

const COLUMNS = `b.id, b.room_id, r.name AS room_name, b.title, b.date, b.start_time, b.end_time,
                 b.attendees, b.notes, b.user_id`;

// Upcoming includes a booking in progress: it has not ended yet.
const NOT_ENDED = '(b.date > ? OR (b.date = ? AND b.end_time > ?))';

export function createMyBookingsRouter(db: Db): Router {
  const router = Router();

  router.get('/me/bookings', (req, res) => {
    const scope = req.query.scope;
    if (scope !== 'upcoming' && scope !== 'past') {
      res.status(400).json({ error: 'Invalid scope: expected upcoming or past' });
      return;
    }
    const n = now();
    const today = toDateString(n);
    const nowTime = toTimeString(n);
    const sql = scope === 'upcoming'
      ? `SELECT ${COLUMNS} FROM bookings b JOIN rooms r ON r.id = b.room_id
         WHERE b.user_id = ? AND ${NOT_ENDED} ORDER BY b.date, b.start_time, r.name`
      : `SELECT ${COLUMNS} FROM bookings b JOIN rooms r ON r.id = b.room_id
         WHERE b.user_id = ? AND NOT ${NOT_ENDED} ORDER BY b.date DESC, b.start_time DESC`;
    const rows = db.prepare(sql).all(CURRENT_USER_ID, today, today, nowTime) as unknown as Row[];
    const out: BookingView[] = rows.map(({ user_id: _userId, ...rest }) => ({ ...rest, mine: true }));
    res.json(out);
  });

  router.delete('/bookings/:id', (req, res) => {
    const id = req.params.id;
    const row = /^[1-9]\d*$/.test(id)
      ? (db.prepare('SELECT user_id, date, end_time FROM bookings WHERE id = ?').get(Number(id)) as
        | { user_id: number; date: string; end_time: string }
        | undefined)
      : undefined;
    if (!row) {
      res.status(404).json({ error: 'Booking not found' });
      return;
    }
    if (row.user_id !== CURRENT_USER_ID) {
      res.status(403).json({ error: 'You can only cancel your own bookings' });
      return;
    }
    const n = now();
    const today = toDateString(n);
    const ended = row.date < today || (row.date === today && row.end_time <= toTimeString(n));
    if (ended) {
      res.status(409).json({ error: 'This booking has already ended' });
      return;
    }
    db.prepare('DELETE FROM bookings WHERE id = ?').run(Number(id));
    res.status(204).end();
  });

  return router;
}
