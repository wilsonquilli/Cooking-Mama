import { EMPTY, cleanGoals, cleanLog, isBrowserKey, readBrowser, wholeNumber, writeBrowser } from './browserData.js';
import { mealKey, recipeKey, rememberPhotos } from './devicePhotos.js';
import { notify } from './toast.js';
import { createValue } from './value.js';

export const MEAL_TYPES = ['Breakfast', 'Lunch', 'Dinner', 'Snack'];

// Everything the pages show. Logged out, it is saved in this browser. Logged in, `remote`
// sends each change to the server instead, and account.js fills this in from the server.
// listId is the family whose meals and groceries are showing, or null for your personal ones.
const ACCOUNT_FIELDS = { families: [], listId: null, news: [] };
const store = createValue({ ...ACCOUNT_FIELDS, ...readBrowser() });
let remote = null;

export const getState = store.get;
export const useStore = store.use;

export function showBrowserData() {
  remote = null;
  store.set({ ...ACCOUNT_FIELDS, ...readBrowser() });
}

export function showAccountData(connection, data = {}) {
  remote = connection;
  store.set({ ...EMPTY, ...ACCOUNT_FIELDS, ...data });
}

window.addEventListener('storage', (event) => {
  if (!remote && isBrowserKey(event.key)) showBrowserData();
});

function update(change, request) {
  const next = { ...store.get(), ...change(store.get()) };
  store.set(next);
  if (remote) {
    if (request) remote.send(request);
    return;
  }
  try {
    writeBrowser(next);
  } catch {
    notify("This browser couldn't save that. Check that storage is allowed and not full.");
  }
}

// crypto.randomUUID is missing when testing on a phone over plain http.
function newId() {
  if (crypto.randomUUID) return crypto.randomUUID();
  const hex = Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte, i) => {
    let value = byte;
    if (i === 6) value = (byte & 0x0f) | 0x40;
    if (i === 8) value = (byte & 0x3f) | 0x80;
    return value.toString(16).padStart(2, '0');
  }).join('');
  return hex.replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/, '$1-$2-$3-$4-$5');
}

const inList = (path) => {
  const { listId } = store.get();
  return listId ? `${path}?family=${listId}` : path;
};

/* Recipes */

export function saveRecipe(recipe) {
  const existing = store.get().recipes.find((r) => r.id === recipe.id);
  const saved = {
    favorite: false, familyIds: [], isMine: true, canEdit: true, ...recipe,
    id: recipe.id || newId(), calories: wholeNumber(recipe.calories),
  };
  const { title, ingredients, steps, tags, calories, familyIds } = saved;
  const body = { title, ingredients, steps, tags, calories, ...(saved.isMine && { familyIds }) };
  if (remote) rememberPhotos(remote.userId, { [recipeKey(saved.id)]: saved.photo });

  update(({ recipes }) => ({
    recipes: existing ? recipes.map((r) => (r.id === saved.id ? saved : r)) : [saved, ...recipes],
  }), async (call) => {
    if (existing) await call('PATCH', `/recipes/${saved.id}`, body);
    else await call('POST', '/recipes', { id: saved.id, ...body });
    if (!existing && saved.favorite) await call('PUT', `/recipes/${saved.id}/saved`);
  });
  return saved;
}

export function toggleFavorite(id) {
  const favorite = !store.get().recipes.find((r) => r.id === id)?.favorite;
  update(({ recipes }) => ({
    recipes: recipes.map((r) => (r.id === id ? { ...r, favorite } : r)),
  }), (call) => call(favorite ? 'PUT' : 'DELETE', `/recipes/${id}/saved`));
}

export function deleteRecipe(recipe) {
  update(
    ({ recipes }) => ({ recipes: recipes.filter((r) => r.id !== recipe.id) }),
    (call) => call('DELETE', `/recipes/${recipe.id}`),
  );
  notify(`Deleted ${recipe.title}.`, () => saveRecipe(recipe));
}

/* Meals */

export function setMeal(day, type, meal) {
  const path = inList(`/meals/${day}/${type}`);
  if (remote) rememberPhotos(remote.userId, { [mealKey(store.get().listId, day, type)]: meal?.photo });
  update(({ meals }) => {
    const slots = { ...meals[day] };
    if (meal) slots[type] = meal;
    else delete slots[type];
    return { meals: { ...meals, [day]: slots } };
  }, (call) => (meal
    ? call('PUT', path, { name: meal.name, calories: wholeNumber(meal.calories), recipeId: meal.recipeId || null })
    : call('DELETE', path)));
}

export function plannedCalories(meals, day) {
  return Object.values(meals[day] || {}).reduce((sum, meal) => sum + (Number(meal.calories) || 0), 0);
}

/* Groceries */

const sameName = (a, b) => a.trim().toLowerCase() === b.trim().toLowerCase();

function insertGroceries(items) {
  const path = inList('/groceries');
  update(({ groceries }) => ({ groceries: [...groceries, ...items] }), (call) => call('POST', path, {
    items: items.map(({ id, name, category, done }) => ({ id, name, category, done })),
  }));
}

// Skips anything still waiting to be bought. Returns how many items were added.
export function addGroceries(items) {
  const added = [];
  const waiting = getState().groceries.filter((g) => !g.done);
  for (const item of items) {
    const name = item.name.trim().slice(0, 120);
    if (!name || [...waiting, ...added].some((g) => sameName(g.name, name))) continue;
    added.push({ id: newId(), name, category: item.category, done: false });
  }
  // The server takes up to 200 at a time.
  for (let i = 0; i < added.length; i += 200) insertGroceries(added.slice(i, i + 200));
  return added.length;
}

export function updateGrocery(id, change) {
  const path = inList(`/groceries/${id}`);
  update(({ groceries }) => ({
    groceries: groceries.map((g) => (g.id === id ? { ...g, ...change } : g)),
  }), (call) => call('PATCH', path, change));
}

export function removeGroceries(ids) {
  const path = inList('/groceries');
  const { groceries: before, listId } = getState();
  update(
    ({ groceries }) => ({ groceries: groceries.filter((g) => !ids.includes(g.id)) }),
    (call) => call('DELETE', path, { ids }),
  );
  const removed = before.filter((g) => ids.includes(g.id));
  const label = removed.length === 1 ? removed[0].name : `${removed.length} items`;
  notify(`Removed ${label}.`, () => {
    if (getState().listId === listId) insertGroceries(removed);
    else notify('Go back to that list to undo this.');
  });
}

/* Nutrition */

export function logValue(day, metric, value) {
  const [clean] = metric === 'weight' ? [value] : Object.values(cleanLog({ [metric]: value }));
  update(({ log }) => ({ log: { ...log, [day]: { ...log[day], [metric]: clean } } }));
  remote?.queueLog(day, { [metric]: clean });
}

export function saveGoals(goals) {
  update(() => ({ goals }), (call) => call('PATCH', '/nutrition/profile', cleanGoals(goals)));
}
