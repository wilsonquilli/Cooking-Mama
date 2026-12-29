// What someone saved in this browser without an account, and how it moves into one.
const STORAGE_KEY = 'cooking-mama';
const SIGNUP_KEY = 'cooking-mama-signup';

export const DEFAULT_GOALS = {
  calories: 2200, protein: 150, carbs: 250, water: 3, steps: 10000, exercise: 120, sleep: 8, weight: 180,
};
export const EMPTY = { recipes: [], meals: {}, groceries: [], log: {}, goals: DEFAULT_GOALS };

// The most the server accepts for one day.
const DAILY_LIMITS = {
  calories: 20000, protein: 2000, carbs: 2000, water: 50, steps: 200000, exercise: 1440, sleep: 24,
};
const WHOLE = ['steps', 'exercise'];

export const lines = (text) => text.split('\n').map((line) => line.trim()).filter(Boolean);
export const wholeNumber = (value) => Math.min(100000, Math.max(0, Math.round(Number(value) || 0))) || null;

// Weight is only sent once it is plausible, so typing "220" doesn't save "2" and "22" on the way.
export const isWeight = (value) => value >= 50 && value <= 1000;

export function cleanLog(entry) {
  const clean = {};
  for (const [key, limit] of Object.entries(DAILY_LIMITS)) {
    if (entry[key] === undefined) continue;
    const value = Math.min(limit, Math.max(0, Number(entry[key]) || 0));
    clean[key] = WHOLE.includes(key) ? Math.round(value) : value;
  }
  if (entry.weight === 0) clean.weight = null;
  else if (isWeight(entry.weight)) clean.weight = entry.weight;
  return clean;
}

export function cleanGoals({ weight, ...goals }) {
  const { weight: _weight, ...daily } = cleanLog(goals);
  daily.water = Math.min(20, daily.water ?? DEFAULT_GOALS.water);
  return { goals: daily, goalWeightLb: isWeight(weight) ? weight : null };
}

// Recipes used to keep their steps as one block of text.
const upgradeRecipe = ({ instructions, ...recipe }) => ({
  ...recipe,
  steps: recipe.steps ?? lines(instructions || '').map((text) => ({ text, minutes: null })),
});

export function readBrowser() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY)) || {};
    return {
      ...EMPTY,
      ...saved,
      recipes: (saved.recipes || []).map(upgradeRecipe),
      goals: { ...DEFAULT_GOALS, ...saved.goals },
    };
  } catch {
    return EMPTY;
  }
}

export function writeBrowser({ recipes, meals, groceries, log, goals }) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify({ recipes, meals, groceries, log, goals }));
}

export function clearBrowser() {
  localStorage.removeItem(STORAGE_KEY);
  localStorage.removeItem(SIGNUP_KEY);
}

export const isBrowserKey = (key) => key === STORAGE_KEY;

export function hasBrowserData() {
  const { recipes, meals, groceries, log } = readBrowser();
  return Boolean(recipes.length || groceries.length || Object.keys(log).length
    || Object.values(meals).some((slots) => Object.keys(slots).length));
}

// Signing up marks this browser's data as belonging to that new account, so it moves in by
// itself. Logging in to an existing account asks first: it could be someone else's.
export const markForSignup = (email) => localStorage.setItem(SIGNUP_KEY, email.toLowerCase());
export const clearSignupMark = () => localStorage.removeItem(SIGNUP_KEY);
export const isMarkedFor = (email) => localStorage.getItem(SIGNUP_KEY) === email?.toLowerCase();

const split = (text, size) => text.match(new RegExp(`[\\s\\S]{1,${size}}`, 'g')) || [];

export function toImport(data) {
  const meals = [];
  for (const [day, slots] of Object.entries(data.meals)) {
    for (const [type, meal] of Object.entries(slots)) {
      meals.push({
        day, type, name: meal.name.slice(0, 120), calories: wholeNumber(meal.calories), recipeImportId: meal.recipeId || null,
      });
    }
  }
  const changedGoals = JSON.stringify(data.goals) !== JSON.stringify(DEFAULT_GOALS);
  return {
    recipes: data.recipes.map((r) => ({
      importId: r.id,
      title: r.title.slice(0, 120),
      ingredients: r.ingredients.flatMap((item) => split(item, 200)),
      steps: r.steps.flatMap(({ text, minutes }) => split(text, 1000).map((part, i) => ({ text: part, minutes: i ? null : minutes }))),
      tags: r.tags.map((tag) => tag.slice(0, 30)).slice(0, 20),
      calories: wholeNumber(r.calories),
      favorite: Boolean(r.favorite),
    })),
    meals,
    groceries: data.groceries.map(({ name, category, done }) => ({ name: name.slice(0, 120), category, done })),
    logs: Object.entries(data.log).map(([day, entry]) => ({ day, ...cleanLog(entry) })),
    goals: changedGoals ? cleanGoals(data.goals).goals : {},
  };
}
