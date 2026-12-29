import { Router } from 'express';
import { z } from 'zod';
import { calories, day, text } from '../validation.js';
import { category } from './groceries.js';
import { slot } from './meals.js';
import { goals, logChange } from './nutrition.js';
import { step } from './recipes.js';

const importId = z.string().min(1).max(100);

// Everything the website kept in the browser before the person had an account.
const browserData = z.object({
  recipes: z.array(z.object({
    importId,
    title: text(120),
    ingredients: z.array(text(200)).max(100),
    steps: z.array(step).max(100),
    tags: z.array(text(30)).max(20).default([]),
    calories: calories.default(null),
    favorite: z.boolean().default(false),
  })).max(1000).default([]),
  meals: z.array(slot.extend({
    name: text(120), calories: calories.default(null), recipeImportId: importId.nullable().default(null),
  })).max(5000).default([]),
  groceries: z.array(z.object({ name: text(120), category, done: z.boolean() })).max(1000).default([]),
  logs: z.array(logChange.extend({ day })).max(5000).default([]),
  goals: goals.default({}),
});

// Moves browser data into the account as private, personal data. It is all or nothing, never
// replaces what the account already has, and is safe to repeat if the connection drops.
export function importRoutes(db) {
  const router = Router();

  router.post('/', async (req, res) => {
    const data = browserData.parse(req.body);

    const recipeIds = await db.transaction(async (tx) => {
      await tx.query(
        `insert into recipes (owner_id, import_id, title, ingredients, steps, tags, calories)
         select $1::uuid, r."importId", r.title, r.ingredients, r.steps, r.tags, r.calories
         from jsonb_to_recordset($2::jsonb)
           as r ("importId" text, title text, ingredients text[], steps jsonb, tags text[], calories int)
         on conflict (owner_id, import_id) do nothing`,
        [req.me.id, JSON.stringify(data.recipes)]);
      const moved = await tx.query(
        `select r.id, r.import_id as "importId" from recipes r where r.owner_id = $1 and r.import_id = any($2::text[])`,
        [req.me.id, data.recipes.map((r) => r.importId)]);
      const ids = Object.fromEntries(moved.map((r) => [r.importId, r.id]));

      await tx.query(
        'insert into saved_recipes (user_id, recipe_id) select $1::uuid, unnest($2::uuid[]) on conflict do nothing',
        [req.me.id, data.recipes.filter((r) => r.favorite).map((r) => ids[r.importId])]);

      // A meal whose recipe was deleted in the browser keeps its name and loses only the link.
      await tx.query(
        `insert into meals (user_id, day, type, name, calories, recipe_id)
         select $1::uuid, m.day, m.type, m.name, m.calories, m."recipeId"
         from jsonb_to_recordset($2::jsonb)
           as m (day date, type text, name text, calories int, "recipeId" uuid)
         on conflict (scope_id, day, type) do nothing`,
        [req.me.id, JSON.stringify(data.meals.map((m) => ({ ...m, recipeId: ids[m.recipeImportId] ?? null })))]);

      await tx.query(
        `insert into groceries (user_id, name, category, done)
         select $1::uuid, i.name, i.category, i.done
         from jsonb_to_recordset($2::jsonb) as i (name text, category text, done boolean)
         where not exists (select 1 from groceries g
           where g.scope_id = $1::uuid and lower(g.name) = lower(i.name) and g.done = i.done)`,
        [req.me.id, JSON.stringify(data.groceries)]);

      await tx.query(
        `insert into daily_logs (user_id, day, calories, protein, carbs, fat, water, steps, exercise, sleep, weight)
         select $1::uuid, l.day, coalesce(l.calories, 0), coalesce(l.protein, 0), coalesce(l.carbs, 0), coalesce(l.fat, 0),
           coalesce(l.water, 0), coalesce(l.steps, 0), coalesce(l.exercise, 0), coalesce(l.sleep, 0), l.weight
         from jsonb_to_recordset($2::jsonb) as l (day date, calories numeric, protein numeric, carbs numeric, fat numeric,
           water numeric, steps int, exercise int, sleep numeric, weight numeric)
         on conflict (user_id, day) do nothing`,
        [req.me.id, JSON.stringify(data.logs)]);

      if (Object.keys(data.goals).length) {
        await tx.query(
          `insert into nutrition_profiles (user_id, goals) values ($1, $2::jsonb)
           on conflict (user_id) do update set goals = excluded.goals where nutrition_profiles.goals = '{}'`,
          [req.me.id, JSON.stringify(data.goals)]);
      }
      return ids;
    });

    // Old id to new id, so the website can attach each recipe's photo afterwards.
    res.json({ recipeIds });
  });

  return router;
}
