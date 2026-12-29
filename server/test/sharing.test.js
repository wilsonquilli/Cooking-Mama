import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { RICE, startApp } from './helpers.js';

let app;
before(async () => { app = await startApp(); });
after(() => app.close());

const PB = { items: [{ name: 'Peanut Butter', category: 'Snacks' }] };

test('"Brenda added Peanut Butter to Grocery List" shows for the family', async () => {
  const [katty, brenda, { inFamily }] = await app.makeFamily('Katty', 'Brenda');
  await brenda('POST', inFamily('/groceries'), PB);
  const expected = 'Brenda added Peanut Butter to Grocery List';

  const [item] = (await katty('GET', inFamily('/groceries'))).body;
  assert.equal(item.lastEdit.text, expected);

  const [news] = (await katty('GET', inFamily('/activity?area=groceries'))).body;
  assert.equal(news.text, expected);
  assert.equal(news.isNew, true);
  assert.equal((await brenda('GET', inFamily('/activity?area=groceries'))).body[0].isNew, false);

  await katty('POST', inFamily('/activity/seen'), { area: 'groceries', lastId: news.id });
  assert.equal((await katty('GET', inFamily('/activity?area=groceries'))).body[0].isNew, false);
});

test('groceries: duplicates, edits, checking off and removing', async () => {
  const [katty, brenda, { inFamily }] = await app.makeFamily('Katty', 'Brenda');
  const [item] = (await katty('POST', inFamily('/groceries'), PB)).body;
  assert.deepEqual((await brenda('POST', inFamily('/groceries'), { items: [{ name: 'peanut butter' }] })).body, []);
  assert.equal((await brenda('PATCH', inFamily(`/groceries/${item.id}`), { done: true })).body.lastEdit.text, 'Brenda checked off Peanut Butter');
  assert.equal((await katty('PATCH', inFamily(`/groceries/${item.id}`), { name: 'Jam' })).body.lastEdit.text, 'Katty changed Peanut Butter to Jam on Grocery List');
  await brenda('DELETE', inFamily('/groceries'), { ids: [item.id] });
  assert.deepEqual((await katty('GET', inFamily('/groceries'))).body, []);
  assert.equal((await katty('GET', inFamily('/activity?area=groceries'))).body[0].text, 'Brenda removed Jam from Grocery List');
});

test('people outside the family see and change nothing', async () => {
  const [katty, { inFamily }] = await app.makeFamily('Katty');
  const stranger = await app.signUp('Stranger');
  const [item] = (await katty('POST', inFamily('/groceries'), PB)).body;
  await katty('PUT', inFamily('/meals/2026-12-29/Dinner'), { name: 'Ceviche' });
  for (const path of ['/groceries', '/meals?from=2026-12-01&to=2026-12-31', '/activity']) {
    assert.equal((await stranger('GET', inFamily(path))).status, 404, path);
  }
  assert.equal((await stranger('POST', inFamily('/groceries'), PB)).status, 404);
  // Knowing an item's id doesn't help from a personal list either.
  assert.equal((await stranger('PATCH', `/groceries/${item.id}`, { done: true })).status, 404);
  await stranger('DELETE', '/groceries', { ids: [item.id] });
  assert.equal((await katty('GET', inFamily('/groceries'))).body.length, 1);
});

test('the meal plan is shared and says who changed what', async () => {
  const [katty, brenda, { inFamily }] = await app.makeFamily('Katty', 'Brenda');
  await katty('PUT', inFamily('/meals/2026-12-29/Dinner'), { name: 'Ceviche', calories: 400 });
  const changed = await brenda('PUT', inFamily('/meals/2026-12-29/Dinner'), { name: 'Tacos' });
  assert.equal(changed.body.lastEdit.text, 'Brenda changed Dinner on Tuesday, Dec 29 from Ceviche to Tacos');
  const { body } = await katty('GET', inFamily('/meals?from=2026-12-27&to=2027-01-02'));
  assert.deepEqual(body.map((m) => [m.day, m.type, m.name, m.calories]), [['2026-12-29', 'Dinner', 'Tacos', null]]);
  assert.equal((await katty('DELETE', inFamily('/meals/2026-12-29/Dinner'))).status, 204);
  assert.equal((await katty('DELETE', inFamily('/meals/2026-12-29/Dinner'))).status, 404);
  assert.equal((await katty('PUT', inFamily('/meals/2026-02-31/Dinner'), { name: 'x' })).status, 400);
});

test('everyone also has a personal list nobody else is told about', async () => {
  const [solo, sister, { inFamily }] = await app.makeFamily('Solo', 'Sister');
  await solo('POST', '/groceries', PB);
  assert.deepEqual((await sister('GET', inFamily('/groceries'))).body, []);
  assert.deepEqual((await sister('GET', inFamily('/activity?area=groceries'))).body, []);
  const [item] = (await solo('GET', '/groceries')).body;
  assert.equal(item.name, 'Peanut Butter');
  assert.equal(item.lastEdit, null);
});

test('recipes can be private, family or public', async () => {
  const [katty, brenda, family] = await app.makeFamily('Katty', 'Brenda');
  const stranger = await app.signUp('Stranger');
  const { body: recipe } = await katty('POST', '/recipes', RICE);
  const path = `/recipes/${recipe.id}`;
  const seenBy = async () => Promise.all([brenda, stranger].map(async (who) => (await who('GET', path)).status));

  assert.deepEqual(await seenBy(), [404, 404]);
  await katty('PATCH', path, { familyIds: [family.id] });
  assert.deepEqual(await seenBy(), [200, 404]);
  assert.equal((await brenda('GET', '/recipes')).body[0].lastEdit.text, 'Katty added Rice to Recipes');
  await katty('PATCH', path, { familyIds: [], isPublic: true });
  assert.deepEqual(await seenBy(), [200, 200]);
  const shared = (await stranger('GET', path)).body;
  assert.equal(shared.canEdit, false);
  assert.equal(shared.lastEdit, null);
  assert.equal((await stranger('PATCH', path, { title: 'Mine now' })).status, 403);
  assert.ok((await stranger('GET', '/recipes/public')).body.some((r) => r.id === recipe.id));
});

test('family can edit a shared recipe, but only its owner can share or delete it', async () => {
  const [katty, brenda, family] = await app.makeFamily('Katty', 'Brenda');
  const { body: recipe } = await katty('POST', '/recipes', { ...RICE, familyIds: [family.id] });
  const path = `/recipes/${recipe.id}`;
  const steps = [{ text: 'Rinse rice' }, { text: 'Leave in oven', minutes: 10 }];
  const edited = await brenda('PATCH', path, { steps });
  assert.deepEqual(edited.body.steps, [{ text: 'Rinse rice', minutes: null }, { text: 'Leave in oven', minutes: 10 }]);
  assert.equal(edited.body.lastEdit.text, 'Brenda edited Rice in Recipes');
  assert.equal((await brenda('PATCH', path, { isPublic: true })).status, 403);
  assert.equal((await brenda('PATCH', path, { familyIds: [] })).status, 403);
  assert.equal((await brenda('DELETE', path)).status, 403);
  assert.equal((await katty('DELETE', path)).status, 204);
});

test('saving a public recipe, and planning only recipes you can see', async () => {
  const cook = await app.signUp('Cook');
  const fan = await app.signUp('Fan');
  const { body: recipe } = await cook('POST', '/recipes', { ...RICE, isPublic: true });
  await fan('PUT', `/recipes/${recipe.id}/saved`);
  assert.equal((await fan('GET', '/recipes')).body[0].saved, true);
  const plan = { name: 'Rice', recipeId: recipe.id };
  assert.equal((await fan('PUT', '/meals/2026-12-29/Lunch', plan)).body.recipeId, recipe.id);
  await cook('PATCH', `/recipes/${recipe.id}`, { isPublic: false });
  assert.deepEqual((await fan('GET', '/recipes')).body, []);
  assert.equal((await fan('PUT', '/meals/2026-12-30/Lunch', plan)).status, 404);
  assert.equal((await fan('PUT', `/recipes/${recipe.id}/saved`)).status, 404);
});

test('you can only share with your own families, and bad input is explained', async () => {
  const solo = await app.signUp('Solo');
  const [, family] = await app.makeFamily('Katty');
  assert.equal((await solo('POST', '/recipes', { ...RICE, familyIds: [family.id] })).status, 400);
  assert.match((await solo('POST', '/recipes', { ...RICE, steps: [] })).body.error, /at least one step/);
  assert.equal((await solo('GET', '/recipes/not-an-id')).status, 400);
});

test('each family has its own lists, recipes and news', async () => {
  const [katty, brenda, home] = await app.makeFamily('Katty', 'Brenda');
  const [abuela, work] = await app.makeFamily('Abuela');
  await katty('POST', '/families/join', { code: work.code });
  await katty('POST', home.inFamily('/groceries'), PB);
  assert.deepEqual((await abuela('GET', work.inFamily('/groceries'))).body, []);

  const { body: recipe } = await katty('POST', '/recipes', { ...RICE, familyIds: [home.id, work.id] });
  const path = `/recipes/${recipe.id}`;
  // People only learn about the families they are in themselves.
  assert.deepEqual((await brenda('GET', path)).body.familyIds, [home.id]);
  await katty('PATCH', path, { familyIds: [home.id] });
  assert.equal((await abuela('GET', path)).status, 404);
  assert.equal((await abuela('GET', work.inFamily('/activity?area=recipes'))).body[0].text, 'Katty stopped sharing Rice');
  assert.equal((await brenda('GET', home.inFamily('/activity?area=recipes'))).body[0].text, 'Katty added Rice to Recipes');
});

test('sending the same new recipe or grocery item twice adds it once', async () => {
  const [katty, brenda, family] = await app.makeFamily('Katty', 'Brenda');
  const recipe = { ...RICE, id: crypto.randomUUID(), familyIds: [family.id] };
  assert.equal((await katty('POST', '/recipes', recipe)).body.id, recipe.id);
  assert.equal((await katty('POST', '/recipes', recipe)).status, 201);
  assert.equal((await katty('GET', family.inFamily('/activity?area=recipes'))).body.length, 1);
  // An id that belongs to someone else changes nothing of theirs.
  await brenda('POST', '/recipes', { ...recipe, title: 'Taken over', familyIds: [] });
  assert.equal((await katty('GET', `/recipes/${recipe.id}`)).body.title, 'Rice');

  const items = [{ id: crypto.randomUUID(), name: 'Milk', category: 'Protein', done: true }];
  await katty('POST', '/groceries', { items });
  await katty('POST', '/groceries', { items });
  assert.deepEqual((await katty('GET', '/groceries')).body.map((g) => [g.id, g.done]), [[items[0].id, true]]);
});
