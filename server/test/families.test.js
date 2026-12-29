import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { RICE, startApp } from './helpers.js';

let app;
before(async () => { app = await startApp(); });
after(() => app.close());

test('joining needs the right code, typed any way', async () => {
  const [, family] = await app.makeFamily('Katty');
  const brenda = await app.signUp('Brenda');
  assert.match(family.code, /^[A-Z2-9]{8}$/);
  assert.equal((await brenda('POST', '/families/join', { code: 'WRONG222' })).status, 404);
  assert.equal((await brenda('GET', `/families/${family.id}`)).status, 404);
  const typed = `${family.code.slice(0, 4)}-${family.code.slice(4)}`.toLowerCase();
  const joined = await brenda('POST', '/families/join', { code: typed });
  assert.deepEqual(joined.body.members.map((m) => [m.name, m.isHeadOfHousehold]), [['Katty', true], ['Brenda', false]]);
  assert.equal((await brenda('POST', '/families/join', { code: typed })).status, 409);
});

test('three families is the most, even when joining several at once', async () => {
  const brenda = await app.signUp('Brenda');
  const families = [];
  for (const name of ['A', 'B', 'C', 'D', 'E']) families.push((await app.makeFamily(name))[1]);
  const statuses = await Promise.all(families.map(async ({ code }) => (await brenda('POST', '/families/join', { code })).status));
  assert.deepEqual(statuses.sort(), [200, 200, 200, 409, 409]);
  assert.equal((await brenda('POST', '/families', { name: 'Fourth' })).status, 409);
  const { body: mine } = await brenda('GET', '/families');
  assert.equal(mine.length, 3);
  await brenda('DELETE', `/families/${mine[0].id}/members/${brenda.id}`);
  assert.equal((await brenda('POST', '/families', { name: 'Third' })).status, 201);
});

test('guessing codes gets blocked', async () => {
  const guesser = await app.signUp('Guesser');
  const statuses = [];
  for (let i = 0; i < 11; i += 1) statuses.push((await guesser('POST', '/families/join', { code: 'AAAA2222' })).status);
  assert.equal(statuses[9], 404);
  assert.equal(statuses[10], 429);
});

test('only the Head of Household can change the code or remove people', async () => {
  const [katty, brenda, family] = await app.makeFamily('Katty', 'Brenda');
  const path = `/families/${family.id}`;
  const refused = await brenda('POST', `${path}/code`);
  assert.equal(refused.status, 403);
  assert.match(refused.body.error, /Head of Household/);
  assert.equal((await brenda('DELETE', `${path}/members/${katty.id}`)).status, 403);
  assert.notEqual((await katty('POST', `${path}/code`)).body.code, family.code);
  assert.equal((await katty('DELETE', `${path}/members/${brenda.id}`)).status, 204);
  assert.deepEqual((await brenda('GET', '/families')).body, []);
  assert.equal((await brenda('POST', '/families/join', { code: family.code })).status, 404);
});

test('a Head of Household has no power over other families', async () => {
  const [, brenda, family] = await app.makeFamily('Katty', 'Brenda');
  const [stranger, own] = await app.makeFamily('Stranger');
  assert.equal((await stranger('DELETE', `/families/${family.id}/members/${brenda.id}`)).status, 404);
  assert.equal((await stranger('DELETE', `/families/${own.id}/members/${brenda.id}`)).status, 404);
  assert.equal((await stranger('POST', `/families/${family.id}/code`)).status, 404);
});

test('leaving stops sharing with that family only, and the next member takes over', async () => {
  const [katty, brenda, family] = await app.makeFamily('Katty', 'Brenda');
  const luis = await app.signUp('Luis');
  await luis('POST', '/families/join', { code: family.code });
  const { body: other } = await katty('POST', '/families', { name: 'Other' });
  const { body: recipe } = await katty('POST', '/recipes', { ...RICE, familyIds: [family.id, other.id] });

  assert.equal((await katty('DELETE', `/families/${family.id}/members/${katty.id}`)).status, 204);
  assert.equal((await brenda('GET', `/families/${family.id}`)).body.headOfHouseholdId, brenda.id);
  assert.equal((await brenda('GET', `/recipes/${recipe.id}`)).status, 404);
  assert.deepEqual((await katty('GET', `/recipes/${recipe.id}`)).body.familyIds, [other.id]);

  await brenda('DELETE', `/families/${family.id}/members/${brenda.id}`);
  await luis('DELETE', `/families/${family.id}/members/${luis.id}`);
  assert.deepEqual(await app.db.query('select id from families where id = $1', [family.id]), []);
});

test('deleting an account hands the family on', async () => {
  const [katty, brenda, family] = await app.makeFamily('Katty', 'Brenda');
  await app.db.query('delete from auth.users where id = $1', [katty.id]);
  const { body } = await brenda('GET', `/families/${family.id}`);
  assert.equal(body.headOfHouseholdId, brenda.id);
  assert.equal(body.members.length, 1);
  assert.equal((await katty('GET', '/me')).status, 401);
});
