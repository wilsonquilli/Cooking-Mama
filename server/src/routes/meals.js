import { Router } from 'express';
import { z } from 'zod';
import { lastEdit, logActivity } from '../activity.js';
import { notFound } from '../errors.js';
import { requireScope } from '../scope.js';
import { calories, day, dayRange, id, text } from '../validation.js';
import { canViewRecipe } from './recipes.js';

export const slot = z.object({ day, type: z.enum(['Breakfast', 'Lunch', 'Dinner', 'Snack']) });
const meal = z.object({ name: text(120), calories: calories.default(null), recipeId: id.nullable().default(null) });

const FIELDS = `m.id, m.day::text as day, m.type, m.name, m.calories, m.recipe_id as "recipeId",
  ${lastEdit('m.id', '= m.family_id')} as "lastEdit"`;

// e.g. "Tuesday, Dec 29"
const dayName = (value) => new Date(`${value}T00:00:00Z`).toLocaleDateString('en-US', {
  weekday: 'long', month: 'short', day: 'numeric', timeZone: 'UTC',
});

export function mealRoutes(db) {
  const router = Router();
  router.use(requireScope);

  router.get('/', async (req, res) => {
    const { from, to } = dayRange.parse(req.query);
    res.json(await db.query(
      `select ${FIELDS} from meals m where m.scope_id = $1 and m.day between $2 and $3 order by m.day, m.type`,
      [req.scope.id, from, to]));
  });

  router.put('/:day/:type', async (req, res) => {
    const where = slot.parse(req.params);
    const { name, calories: kcal, recipeId } = meal.parse(req.body);
    if (recipeId && !(await canViewRecipe(db, req.me, recipeId))) throw notFound('Recipe');

    const mealId = await db.transaction(async (tx) => {
      const [before] = await tx.query(
        'select name from meals where scope_id = $1 and day = $2 and type = $3 for update',
        [req.scope.id, where.day, where.type]);
      const [saved] = await tx.query(
        `insert into meals (user_id, family_id, day, type, name, calories, recipe_id)
         values ($1, $2, $3, $4, $5, $6, $7)
         on conflict (scope_id, day, type) do update set
           name = excluded.name, calories = excluded.calories, recipe_id = excluded.recipe_id, updated_at = now()
         returning id`,
        [req.scope.userId, req.scope.familyId, where.day, where.type, name, kcal, recipeId]);
      const when = `${where.type} on ${dayName(where.day)}`;
      let message = `added ${name} to ${when}`;
      if (before) message = before.name === name ? `edited ${name} for ${when}` : `changed ${when} from ${before.name} to ${name}`;
      await logActivity(tx, req.me, req.scope.familyId, 'meals', [{ itemId: saved.id, message }]);
      return saved.id;
    });
    const [saved] = await db.query(`select ${FIELDS} from meals m where m.id = $1`, [mealId]);
    if (!saved) throw notFound('Meal');
    res.json(saved);
  });

  router.delete('/:day/:type', async (req, res) => {
    const where = slot.parse(req.params);
    await db.transaction(async (tx) => {
      const [removed] = await tx.query(
        'delete from meals where scope_id = $1 and day = $2 and type = $3 returning id, name',
        [req.scope.id, where.day, where.type]);
      if (!removed) throw notFound('Meal');
      await logActivity(tx, req.me, req.scope.familyId, 'meals', [
        { itemId: removed.id, message: `removed ${removed.name} from ${where.type} on ${dayName(where.day)}` }]);
    });
    res.status(204).end();
  });

  return router;
}
