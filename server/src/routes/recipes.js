import { randomUUID } from 'node:crypto';
import { Router } from 'express';
import { z } from 'zod';
import { lastEdit, logActivity } from '../activity.js';
import { HttpError, notFound } from '../errors.js';
import { MAX_FAMILIES, calories, id, text, toUpdate } from '../validation.js';

export const step = z.object({
  text: text(1000),
  minutes: z.number().int().min(1).max(10_080).nullable().default(null),
});

const fields = {
  title: text(120),
  ingredients: z.array(text(200)).min(1, 'Add at least one ingredient.').max(100),
  steps: z.array(step).min(1, 'Add at least one step.').max(100),
  tags: z.array(text(30).toLowerCase()).max(20).transform((tags) => [...new Set(tags)]),
  calories,
  familyIds: z.array(id).max(MAX_FAMILIES).transform((ids) => [...new Set(ids)]),
  isPublic: z.boolean(),
};

// The website picks the id, so sending the same recipe again after a dropped connection is safe.
const newRecipe = z.object({
  id: id.optional(),
  ...fields,
  tags: fields.tags.default([]),
  calories: calories.default(null),
  familyIds: fields.familyIds.default([]),
  isPublic: z.boolean().default(false),
});
const recipeChange = z.object(fields).partial();

const COLUMNS = {
  title: 'title',
  ingredients: 'ingredients',
  steps: 'steps',
  tags: 'tags',
  calories: 'calories',
  isPublic: 'is_public',
};

// $1 is always the signed-in user and $2 the ids of their families.
const IN_FAMILY = `exists (
  select 1 from recipe_families rf where rf.recipe_id = r.id and rf.family_id = any($2::uuid[]))`;
const CAN_VIEW = `(r.owner_id = $1 or r.is_public or ${IN_FAMILY})`;

const SELECT = `
  select r.id, r.title, r.ingredients, r.steps, r.tags, r.calories,
    r.is_public as "isPublic",
    array(select rf.family_id from recipe_families rf
      where rf.recipe_id = r.id and rf.family_id = any($2::uuid[]) order by rf.family_id) as "familyIds",
    r.created_at as "createdAt", r.updated_at as "updatedAt",
    json_build_object('id', p.id, 'name', p.display_name) as owner,
    (r.owner_id = $1) as "isMine",
    (r.owner_id = $1 or ${IN_FAMILY}) as "canEdit",
    exists (select 1 from saved_recipes s where s.recipe_id = r.id and s.user_id = $1) as saved,
    case when r.owner_id = $1 or ${IN_FAMILY} then ${lastEdit('r.id', '= any($2::uuid[])')} end as "lastEdit"
  from recipes r join profiles p on p.id = r.owner_id`;

export async function canViewRecipe(db, me, recipeId) {
  const [recipe] = await db.query(
    `select 1 from recipes r where r.id = $3 and ${CAN_VIEW}`, [me.id, me.familyIds, recipeId]);
  return Boolean(recipe);
}

export function recipeRoutes(db) {
  const router = Router();

  const getRecipe = async (me, recipeId) => {
    const [recipe] = await db.query(
      `${SELECT} where r.id = $3 and ${CAN_VIEW}`, [me.id, me.familyIds, recipeId]);
    if (!recipe) throw notFound('Recipe');
    return recipe;
  };

  // Locking the memberships means nobody can leave a family halfway through sharing with it.
  const shareWith = async (tx, me, recipeId, familyIds) => {
    if (!familyIds.length) return;
    const shared = await tx.query(
      `with mine as (
         select family_id from family_members where user_id = $1 and family_id = any($3::uuid[]) for share)
       insert into recipe_families (recipe_id, family_id) select $2::uuid, family_id from mine returning family_id`,
      [me.id, recipeId, familyIds]);
    if (shared.length !== familyIds.length) {
      throw new HttpError(400, 'You can only share with families you belong to.');
    }
  };

  const tellFamilies = async (tx, me, familyIds, itemId, message) => {
    for (const familyId of familyIds) await logActivity(tx, me, familyId, 'recipes', [{ itemId, message }]);
  };

  // Your cookbook: your own recipes, your families', and public ones you saved.
  router.get('/', async (req, res) => {
    res.json(await db.query(
      `${SELECT} where r.owner_id = $1 or ${IN_FAMILY}
         or (r.is_public and exists (select 1 from saved_recipes s where s.recipe_id = r.id and s.user_id = $1))
       order by r.created_at desc, r.id`, [req.me.id, req.me.familyIds]));
  });

  router.get('/public', async (req, res) => {
    const { page } = z.object({ page: z.coerce.number().int().min(1).max(1000).default(1) }).parse(req.query);
    res.json(await db.query(
      `${SELECT} where r.is_public order by r.created_at desc, r.id limit 24 offset $3`,
      [req.me.id, req.me.familyIds, (page - 1) * 24]));
  });

  router.get('/:id', async (req, res) => {
    res.json(await getRecipe(req.me, id.parse(req.params.id)));
  });

  router.post('/', async (req, res) => {
    const recipe = newRecipe.parse(req.body);
    const recipeId = recipe.id ?? randomUUID();
    await db.transaction(async (tx) => {
      const [created] = await tx.query(
        `insert into recipes (owner_id, title, ingredients, steps, tags, calories, is_public, id)
         values ($1, $2, $3::text[], $4::jsonb, $5::text[], $6, $7, $8) on conflict (id) do nothing returning id`,
        [req.me.id, recipe.title, recipe.ingredients, JSON.stringify(recipe.steps), recipe.tags,
          recipe.calories, recipe.isPublic, recipeId]);
      if (!created) return;
      await shareWith(tx, req.me, created.id, recipe.familyIds);
      await tellFamilies(tx, req.me, recipe.familyIds, created.id, `added ${recipe.title} to Recipes`);
    });
    res.status(201).json(await getRecipe(req.me, recipeId));
  });

  router.patch('/:id', async (req, res) => {
    const recipeId = id.parse(req.params.id);
    const change = recipeChange.parse(req.body);
    const before = await getRecipe(req.me, recipeId);
    if (!before.canEdit) throw new HttpError(403, 'You can only edit your own or your family’s recipes.');
    if (!before.isMine && (change.familyIds || change.isPublic !== undefined)) {
      throw new HttpError(403, `Only ${before.owner.name} can change who sees this recipe.`);
    }

    if (change.steps) change.steps = JSON.stringify(change.steps);
    const { keys, sets, values } = toUpdate(change, COLUMNS, 4);
    await db.transaction(async (tx) => {
      // Permission is checked again here in case sharing changed since the read above.
      const [after] = await tx.query(
        `update recipes r set ${[...sets, 'updated_at = now()'].join(', ')}
         where r.id = $3 and (r.owner_id = $1 or ${IN_FAMILY}) returning r.title`,
        [req.me.id, req.me.familyIds, recipeId, ...values]);
      if (!after) throw notFound('Recipe');

      const shared = (await tx.query(
        'select family_id as id from recipe_families where recipe_id = $1', [recipeId])).map((row) => row.id);
      const wanted = change.familyIds ?? shared;
      const removed = shared.filter((familyId) => !wanted.includes(familyId));
      const added = wanted.filter((familyId) => !shared.includes(familyId));

      await tx.query('delete from recipe_families where recipe_id = $1 and family_id = any($2::uuid[])', [recipeId, removed]);
      await shareWith(tx, req.me, recipeId, added);
      await tellFamilies(tx, req.me, removed, recipeId, `stopped sharing ${before.title}`);
      await tellFamilies(tx, req.me, added, recipeId, `added ${after.title} to Recipes`);
      if (keys.some((key) => key !== 'isPublic')) {
        const kept = shared.filter((familyId) => wanted.includes(familyId));
        await tellFamilies(tx, req.me, kept, recipeId, `edited ${after.title} in Recipes`);
      }
    });
    res.json(await getRecipe(req.me, recipeId));
  });

  router.delete('/:id', async (req, res) => {
    const recipe = await getRecipe(req.me, id.parse(req.params.id));
    if (!recipe.isMine) throw new HttpError(403, `Only ${recipe.owner.name} can delete this recipe.`);
    await db.transaction(async (tx) => {
      await tx.query('delete from recipes where id = $1 and owner_id = $2', [recipe.id, req.me.id]);
      await tellFamilies(tx, req.me, recipe.familyIds, recipe.id, `deleted ${recipe.title} from Recipes`);
    });
    res.status(204).end();
  });

  router.put('/:id/saved', async (req, res) => {
    const recipe = await getRecipe(req.me, id.parse(req.params.id));
    await db.query(
      'insert into saved_recipes (user_id, recipe_id) values ($1, $2) on conflict do nothing', [req.me.id, recipe.id]);
    res.status(204).end();
  });

  router.delete('/:id/saved', async (req, res) => {
    await db.query('delete from saved_recipes where user_id = $1 and recipe_id = $2', [req.me.id, id.parse(req.params.id)]);
    res.status(204).end();
  });

  return router;
}
