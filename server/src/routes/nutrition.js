import { Router } from 'express';
import { z } from 'zod';
import { buildPlan } from '../plan.js';
import { day, dayRange, toUpdate } from '../validation.js';

const amount = (max) => z.number().min(0).max(max);

export const goals = z.object({
  calories: amount(20_000), protein: amount(2000), carbs: amount(2000), fat: amount(2000),
  water: amount(20), steps: amount(200_000), exercise: amount(1440), sleep: amount(24),
}).partial();

const profileChange = z.object({
  sex: z.enum(['female', 'male']).nullable(),
  birthDate: day.refine((value) => value >= '1900-01-01' && value <= new Date().toISOString().slice(0, 10), 'Check the birth date.').nullable(),
  heightIn: z.number().min(36).max(96).nullable(),
  activityLevel: z.enum(['sedentary', 'light', 'moderate', 'very']).nullable(),
  goalWeightLb: z.number().min(50).max(1000).nullable(),
  paceLbPerWeek: z.union([z.literal(0.5), z.literal(1), z.literal(1.5), z.literal(2)]),
  goals,
}).partial();
const PROFILE_COLUMNS = {
  sex: 'sex', birthDate: 'birth_date', heightIn: 'height_in', activityLevel: 'activity_level',
  goalWeightLb: 'goal_weight_lb', paceLbPerWeek: 'pace_lb_per_week', goals: 'goals',
};
const EMPTY_PROFILE = {
  sex: null, birthDate: null, heightIn: null, activityLevel: null, goalWeightLb: null, paceLbPerWeek: 1, goals: {},
};

export const logChange = z.object({
  calories: amount(20_000), protein: amount(2000), carbs: amount(2000), fat: amount(2000),
  water: amount(50), steps: amount(200_000).int(), exercise: amount(1440).int(), sleep: amount(24),
  weight: z.number().min(50).max(1000).nullable(),
}).partial();
const LOG_COLUMNS = Object.fromEntries(Object.keys(logChange.shape).map((key) => [key, key]));

// float8 keeps decimals as numbers; the database driver returns numeric columns as text.
const LOG_FIELDS = `day::text as day, steps, exercise, ${
  ['calories', 'protein', 'carbs', 'fat', 'water', 'sleep', 'weight'].map((c) => `${c}::float8 as ${c}`).join(', ')}`;

export function nutritionRoutes(db) {
  const router = Router();

  const getProfile = async (userId) => {
    const [profile] = await db.query(
      `select sex, birth_date::text as "birthDate", height_in::float8 as "heightIn", activity_level as "activityLevel",
         goal_weight_lb::float8 as "goalWeightLb", pace_lb_per_week::float8 as "paceLbPerWeek", goals
       from nutrition_profiles where user_id = $1`, [userId]);
    return profile ?? EMPTY_PROFILE;
  };

  // Insert the row if it is missing, then change only the fields that were sent.
  const upsert = async (table, keyColumns, keyValues, change, columns) => {
    await db.transaction(async (tx) => {
      await tx.query(
        `insert into ${table} (${keyColumns.join(', ')}) values (${keyColumns.map((_, i) => `$${i + 1}`).join(', ')})
         on conflict do nothing`, keyValues);
      const { keys, sets, values } = toUpdate(change, columns, keyValues.length + 1);
      if (!keys.length) return;
      await tx.query(
        `update ${table} set ${sets.join(', ')} where ${keyColumns.map((c, i) => `${c} = $${i + 1}`).join(' and ')}`,
        [...keyValues, ...values]);
    });
  };

  router.get('/profile', async (req, res) => {
    res.json(await getProfile(req.me.id));
  });

  router.patch('/profile', async (req, res) => {
    const change = profileChange.parse(req.body);
    if (change.goals) change.goals = JSON.stringify(change.goals);
    await upsert('nutrition_profiles', ['user_id'], [req.me.id], change, PROFILE_COLUMNS);
    res.json(await getProfile(req.me.id));
  });

  router.get('/logs', async (req, res) => {
    const { from, to } = dayRange.parse(req.query);
    res.json(await db.query(
      `select ${LOG_FIELDS} from daily_logs where user_id = $1 and day between $2 and $3 order by day`,
      [req.me.id, from, to]));
  });

  router.patch('/logs/:day', async (req, res) => {
    const logDay = day.parse(req.params.day);
    await upsert('daily_logs', ['user_id', 'day'], [req.me.id, logDay], logChange.parse(req.body), LOG_COLUMNS);
    const [log] = await db.query(
      `select ${LOG_FIELDS} from daily_logs where user_id = $1 and day = $2`, [req.me.id, logDay]);
    res.json(log);
  });

  // Uses the most recent weight in the daily log.
  router.get('/plan', async (req, res) => {
    const profile = await getProfile(req.me.id);
    const [latest] = await db.query(
      'select weight::float8 as weight from daily_logs where user_id = $1 and weight is not null order by day desc limit 1',
      [req.me.id]);
    res.json(buildPlan(profile, latest?.weight, new Date().toISOString().slice(0, 10)));
  });

  return router;
}
