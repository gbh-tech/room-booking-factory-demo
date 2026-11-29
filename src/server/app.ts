import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import express, { type ErrorRequestHandler } from 'express';
import type { Db } from './db.ts';
import { createBookingsRouter } from './routes/bookings.ts';
import { createCreateBookingRouter } from './routes/createBooking.ts';
import { createHealthRouter } from './routes/health.ts';
import { createMyBookingsRouter } from './routes/myBookings.ts';
import { createRoomsRouter } from './routes/rooms.ts';
import { createRoomStatusRouter } from './routes/roomStatus.ts';

const WEB_DIR = resolve(import.meta.dirname, '../../dist/web');

export function createApp(db: Db) {
  const app = express();
  app.use(express.json());

  // Routers: one app.use line per router. Screen tickets add their own single line here.
  app.use('/api/health', createHealthRouter());
  app.use('/api/rooms/status', createRoomStatusRouter(db));
  app.use('/api/rooms', createRoomsRouter(db));
  app.use('/api/bookings', createBookingsRouter(db));
  app.use('/api/bookings', createCreateBookingRouter(db));
  app.use('/api', createMyBookingsRouter(db));

  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'Not found' });
  });

  if (existsSync(WEB_DIR)) {
    app.use(express.static(WEB_DIR));
    app.use((req, res, next) => {
      if (req.method !== 'GET') return next();
      res.sendFile(resolve(WEB_DIR, 'index.html'));
    });
  }

  const onError: ErrorRequestHandler = (err, _req, res, _next) => {
    const status = typeof err?.status === 'number' ? err.status : 500;
    res.status(status).json({ error: status === 500 ? 'Internal server error' : String(err.message) });
  };
  app.use(onError);
  return app;
}
