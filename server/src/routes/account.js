import { Router } from 'express';
import { z } from 'zod';
import { text } from '../validation.js';

export function accountRoutes(db) {
  const router = Router();

  router.get('/', (req, res) => {
    res.json(req.me);
  });

  router.patch('/', async (req, res) => {
    const { name } = z.object({ name: text(60) }).parse(req.body);
    await db.query('update profiles set display_name = $2 where id = $1', [req.me.id, name]);
    res.json({ ...req.me, name });
  });

  return router;
}
