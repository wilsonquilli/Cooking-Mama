import { Router } from 'express';
import { z } from 'zod';
import { requireScope } from '../scope.js';

const area = z.enum(['family', 'recipes', 'meals', 'groceries']);

export function activityRoutes(db) {
  const router = Router();

  router.use(requireScope);

  // One family's latest edits. isNew marks other people's edits since you last looked.
  router.get('/', async (req, res) => {
    const query = z.object({ area: area.optional() }).parse(req.query);
    res.json(await db.query(
      `select a.id, a.area, a.item_id as "itemId", a.actor_name || ' ' || a.message as text, a.created_at as at,
         (a.actor_id is distinct from $2 and a.id > coalesce(s.last_id, 0) and a.created_at >= m.joined_at) as "isNew"
       from activity a
       join family_members m on m.family_id = a.family_id and m.user_id = $2
       left join activity_seen s on s.user_id = $2 and s.family_id = a.family_id and s.area = a.area
       where a.family_id = $1 and ($3::text is null or a.area = $3)
       order by a.id desc limit 50`,
      [req.scope.familyId, req.me.id, query.area ?? null]));
  });

  // Send the newest id you showed, so edits that arrived meanwhile still count as new.
  router.post('/seen', async (req, res) => {
    const seen = z.object({ area, lastId: z.number().int().min(1).max(2_147_483_647) }).parse(req.body);
    await db.query(
      `insert into activity_seen (user_id, family_id, area, last_id)
       select $1::uuid, a.family_id, a.area, a.id from activity a where a.id = $3 and a.family_id = $4 and a.area = $2
       on conflict (user_id, family_id, area) do update set last_id = greatest(activity_seen.last_id, excluded.last_id)`,
      [req.me.id, seen.area, seen.lastId, req.scope.familyId]);
    res.status(204).end();
  });

  return router;
}
