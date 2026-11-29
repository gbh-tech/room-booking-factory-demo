import { Router } from 'express';
import type { Health } from '../../shared/types.ts';
import { now, toLocalIso } from '../config.ts';

export function createHealthRouter(): Router {
  const router = Router();
  router.get('/', (_req, res) => {
    const body: Health = { status: 'ok', now: toLocalIso(now()) };
    res.json(body);
  });
  return router;
}
