import { randomUUID } from 'node:crypto';
import { Router } from 'express';
import { z } from 'zod';
import { lastEdit, logActivity } from '../activity.js';
import { notFound } from '../errors.js';
import { requireScope } from '../scope.js';
import { id, text, toUpdate } from '../validation.js';

export const category = z.enum([
  'Fruits', 'Vegetables', 'Grains', 'Protein', 'Household', 'Frozen',
  'Beverages', 'Meat', 'Canned Goods', 'Snacks', 'Sauces', 'Extra',
]);
const newItems = z.object({
  items: z.array(z.object({
    id: id.optional(), name: text(120), category: category.default('Extra'), done: z.boolean().default(false),
  })).min(1).max(200),
});
const itemChange = z.object({ name: text(120), category, done: z.boolean() }).partial();
const COLUMNS = { name: 'name', category: 'category', done: 'done' };

const FIELDS = `g.id, g.name, g.category, g.done, ${lastEdit('g.id', '= g.family_id')} as "lastEdit"`;

export function groceryRoutes(db) {
  const router = Router();
  router.use(requireScope);

  const getItems = (scopeId, ids = null) => db.query(
    `select ${FIELDS} from groceries g
     where g.scope_id = $1 and ($2::uuid[] is null or g.id = any($2::uuid[])) order by g.created_at, g.id`,
    [scopeId, ids]);

  router.get('/', async (req, res) => {
    res.json(await getItems(req.scope.id));
  });

  // Returns only what was added. Anything already waiting to be bought is skipped.
  router.post('/', async (req, res) => {
    const { items } = newItems.parse(req.body);
    const unique = [...new Map(items.map((item) => [item.name.toLowerCase(), item])).values()];
    const added = await db.transaction(async (tx) => {
      const rows = await tx.query(
        `insert into groceries (user_id, family_id, name, category, id, done)
         select $1::uuid, $2::uuid, item.name, item.category, item.id, item.done
         from unnest($3::text[], $4::text[], $6::uuid[], $7::boolean[]) as item (name, category, id, done)
         where not exists (select 1 from groceries g
           where g.scope_id = $5 and not g.done and lower(g.name) = lower(item.name))
         on conflict (id) do nothing returning id, name`,
        [req.scope.userId, req.scope.familyId,
          unique.map((i) => i.name), unique.map((i) => i.category), req.scope.id,
          unique.map((i) => i.id ?? randomUUID()), unique.map((i) => i.done)]);
      await logActivity(tx, req.me, req.scope.familyId, 'groceries', rows.map((row) => (
        { itemId: row.id, message: `added ${row.name} to Grocery List` })));
      return rows;
    });
    res.status(201).json(added.length ? await getItems(req.scope.id, added.map((row) => row.id)) : []);
  });

  router.patch('/:id', async (req, res) => {
    const itemId = id.parse(req.params.id);
    const change = itemChange.parse(req.body);
    await db.transaction(async (tx) => {
      const [before] = await tx.query(
        'select name, category, done from groceries where id = $1 and scope_id = $2 for update', [itemId, req.scope.id]);
      if (!before) throw notFound('Grocery item');
      const { keys, sets, values } = toUpdate(change, COLUMNS, 2);
      const changed = keys.filter((key) => change[key] !== before[key]);
      if (!changed.length) return;
      await tx.query(`update groceries set ${sets.join(', ')} where id = $1`, [itemId, ...values]);

      const name = change.name ?? before.name;
      let message = `moved ${name} to ${change.category}`;
      if (changed.includes('name')) message = `changed ${before.name} to ${name} on Grocery List`;
      else if (changed.includes('done')) message = change.done ? `checked off ${name}` : `put ${name} back on Grocery List`;
      await logActivity(tx, req.me, req.scope.familyId, 'groceries', [{ itemId, message }]);
    });
    const [item] = await getItems(req.scope.id, [itemId]);
    if (!item) throw notFound('Grocery item');
    res.json(item);
  });

  router.delete('/', async (req, res) => {
    const { ids } = z.object({ ids: z.array(id).min(1).max(500) }).parse(req.body);
    await db.transaction(async (tx) => {
      const removed = await tx.query(
        'delete from groceries where scope_id = $1 and id = any($2::uuid[]) returning id, name', [req.scope.id, ids]);
      await logActivity(tx, req.me, req.scope.familyId, 'groceries', removed.map((row) => (
        { itemId: row.id, message: `removed ${row.name} from Grocery List` })));
    });
    res.status(204).end();
  });

  return router;
}
