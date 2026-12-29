import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { startApp } from './helpers.js';

let app;
before(async () => { app = await startApp(); });
after(() => app.close());

const DAY = '2026-12-29';
const RANGE = 'from=2026-12-01&to=2026-12-31';
const BROWSER = {
  recipes: [
    { importId: 'a1', title: 'Shakshuka', ingredients: ['4 eggs'], steps: [{ text: 'Cook' }], tags: ['one pan'], calories: 380, favorite: true },
    { importId: 'b2', title: 'Unfinished', ingredients: [], steps: [] },
  ],
  meals: [
    { day: DAY, type: 'Dinner', name: 'Shakshuka', calories: 380, recipeImportId: 'a1' },
    { day: DAY, type: 'Lunch', name: 'Soup', recipeImportId: 'deleted-recipe' },
  ],
  groceries: [{ name: 'Eggs', category: 'Protein', done: false }, { name: 'Milk', category: 'Protein', done: true }],
  logs: [{ day: DAY, water: 0.5, weight: 220 }],
  goals: { water: 3 },
};

const everything = async (user) => ({
  recipes: (await user('GET', '/recipes')).body.map((r) => [r.title, r.saved, r.isPublic, r.familyIds.length]).sort(),
  meals: (await user('GET', `/meals?${RANGE}`)).body.map((m) => [m.type, m.name, Boolean(m.recipeId)]),
  groceries: (await user('GET', '/groceries')).body.map((g) => [g.name, g.done]).sort(),
  logs: (await user('GET', `/nutrition/logs?${RANGE}`)).body.map((l) => [l.day, l.water, l.weight]),
  goals: (await user('GET', '/nutrition/profile')).body.goals,
});

test('browser data moves in, stays private, and moving twice changes nothing', async () => {
  const [katty, brenda] = await app.makeFamily('Katty', 'Brenda');
  const first = await katty('POST', '/me/import', BROWSER);
  assert.equal(first.status, 200);
  const moved = await everything(katty);
  assert.deepEqual(moved, {
    recipes: [['Shakshuka', true, false, 0], ['Unfinished', false, false, 0]],
    meals: [['Dinner', 'Shakshuka', true], ['Lunch', 'Soup', false]],
    groceries: [['Eggs', false], ['Milk', true]],
    logs: [[DAY, 0.5, 220]],
    goals: { water: 3 },
  });
  assert.deepEqual((await katty('POST', '/me/import', BROWSER)).body, first.body);
  assert.deepEqual(await everything(katty), moved);
  assert.deepEqual((await brenda('GET', '/recipes')).body, []);
});

test('two people can move the same browser data', async () => {
  const [one, two] = await Promise.all([app.signUp('One'), app.signUp('Two')]);
  const a = (await one('POST', '/me/import', BROWSER)).body.recipeIds;
  const b = (await two('POST', '/me/import', BROWSER)).body.recipeIds;
  assert.notEqual(a.a1, b.a1);
});

test('never replaces what the account already has', async () => {
  const user = await app.signUp('User');
  await user('PUT', `/meals/${DAY}/Dinner`, { name: 'Tacos' });
  await user('PATCH', `/nutrition/logs/${DAY}`, { water: 2 });
  await user('PATCH', '/nutrition/profile', { goals: { water: 4 } });
  await user('POST', '/me/import', BROWSER);
  const now = await everything(user);
  assert.deepEqual(now.meals[0], ['Dinner', 'Tacos', false]);
  assert.deepEqual(now.logs, [[DAY, 2, null]]);
  assert.deepEqual(now.goals, { water: 4 });
});

test('is all or nothing, and takes a big cookbook', async () => {
  const user = await app.signUp('User');
  const bad = { ...BROWSER, meals: [{ day: 'someday', type: 'Dinner', name: 'x' }] };
  assert.equal((await user('POST', '/me/import', bad)).status, 400);
  assert.deepEqual((await user('GET', '/recipes')).body, []);

  const recipes = Array.from({ length: 400 }, (_, i) => ({
    importId: `r${i}`, title: `Recipe ${i}`, ingredients: Array(10).fill('1 cup rice'), steps: [{ text: 'x'.repeat(500) }],
  }));
  assert.equal((await user('POST', '/me/import', { recipes })).status, 200);
  assert.equal((await user('GET', '/recipes')).body.length, 400);
});
