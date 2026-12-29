import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { ageOn, buildPlan } from '../src/plan.js';
import { startApp } from './helpers.js';

let app;
before(async () => { app = await startApp(); });
after(() => app.close());

const TODAY = '2026-12-29';
const MAN = { sex: 'male', birthDate: '1996-12-29', heightIn: 70, activityLevel: 'moderate', goalWeightLb: 180, paceLbPerWeek: 1 };

test('matches a Mifflin-St Jeor calculation done by hand', () => {
  // 220 lb = 99.790 kg, 70 in = 177.8 cm, age 30: 997.9 + 1111.25 - 150 + 5 = 1964.2
  const plan = buildPlan(MAN, 220, TODAY);
  assert.equal(plan.restingCalories, 1964);
  assert.equal(plan.maintenanceCalories, 3044); // x 1.55
  assert.equal(plan.calories, 2540); // minus 500 a day for 1 lb a week
  assert.equal(plan.direction, 'lose');
  assert.equal(plan.weeks, 40);
  assert.ok(Math.abs(plan.protein * 4 + plan.carbs * 4 + plan.fat * 9 - plan.calories) < 10);
});

test('gaining and maintaining', () => {
  const gain = buildPlan({ ...MAN, goalWeightLb: 200, paceLbPerWeek: 2 }, 180, TODAY);
  assert.equal(gain.direction, 'gain');
  assert.equal(gain.weeklyChangeLb, 1);
  assert.equal(buildPlan(MAN, 180, TODAY).direction, 'maintain');
});

test('never plans below the daily minimum, or for minors or unhealthy goals', () => {
  const small = { sex: 'female', birthDate: '1970-01-01', heightIn: 62, activityLevel: 'sedentary', goalWeightLb: 120, paceLbPerWeek: 2 };
  const plan = buildPlan(small, 150, TODAY);
  assert.equal(plan.calories, 1200);
  assert.equal(plan.atMinimum, true);
  assert.equal(buildPlan({ ...MAN, birthDate: '2008-12-30' }, 220, TODAY).reason, 'age');
  assert.equal(buildPlan({ ...MAN, goalWeightLb: 110 }, 220, TODAY).reason, 'goal');
  assert.equal(buildPlan({ ...MAN, sex: null }, 220, TODAY).reason, 'incomplete');
});

test('age changes on the birthday', () => {
  assert.equal(ageOn('2000-12-29', TODAY), 26);
  assert.equal(ageOn('2000-12-30', TODAY), 25);
});

test('logs save field by field, stay private, and feed the plan', async () => {
  const [katty, brenda] = await app.makeFamily('Katty', 'Brenda');
  await katty('PATCH', `/nutrition/logs/${TODAY}`, { water: 0.25, calories: 830 });
  const { body: log } = await katty('PATCH', `/nutrition/logs/${TODAY}`, { weight: 220, fat: 12.5 });
  assert.deepEqual(log, {
    day: TODAY, calories: 830, protein: 0, carbs: 0, fat: 12.5, water: 0.25, steps: 0, exercise: 0, sleep: 0, weight: 220,
  });
  const range = '/nutrition/logs?from=2026-12-01&to=2026-12-31';
  assert.equal((await katty('GET', range)).body.length, 1);
  assert.deepEqual((await brenda('GET', range)).body, []);

  assert.equal((await katty('GET', '/nutrition/plan')).body.reason, 'incomplete');
  const saved = await katty('PATCH', '/nutrition/profile', { ...MAN, goals: { water: 3 } });
  assert.deepEqual(saved.body, { ...MAN, goals: { water: 3 } });
  assert.equal((await katty('GET', '/nutrition/plan')).body.direction, 'lose');
  assert.equal((await katty('PATCH', `/nutrition/logs/${TODAY}`, { water: -1 })).status, 400);
});
