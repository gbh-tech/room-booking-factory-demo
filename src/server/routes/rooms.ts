import { Router } from 'express';
import type { Room } from '../../shared/types.ts';
import type { Db } from '../db.ts';

interface RoomRow {
  id: number;
  name: string;
  floor: number;
  capacity: number;
  equipment: string;
}

export function createRoomsRouter(db: Db): Router {
  const router = Router();
  router.get('/', (_req, res) => {
    const rows = db.prepare('SELECT id, name, floor, capacity, equipment FROM rooms ORDER BY id').all() as unknown as RoomRow[];
    const rooms: Room[] = rows.map((r) => ({ ...r, equipment: JSON.parse(r.equipment) as string[] }));
    res.json(rooms);
  });
  return router;
}
