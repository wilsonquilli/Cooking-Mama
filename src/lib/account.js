import { ApiError, api, linkError, supabase } from './api.js';
import {
  DEFAULT_GOALS, clearBrowser, clearSignupMark, cleanGoals, cleanLog, hasBrowserData, isMarkedFor, isWeight, markForSignup, readBrowser, toImport,
} from './browserData.js';
import { addDays, todayKey } from './dates.js';
import { mealKey, readPhotos, recipeKey, rememberPhotos } from './devicePhotos.js';
import { getState, showAccountData, showBrowserData } from './store.js';
import { notify } from './toast.js';
import { createValue } from './value.js';

// status: 'loading' | 'out' | 'in'. ready turns true once the account's data has loaded.
const OUT = { status: 'out', id: null, email: '', name: '', ready: true, error: '', recovering: false };
const account = createValue(supabase ? { ...OUT, status: 'loading', ready: false } : OUT);
const patch = (change) => account.set({ ...account.get(), ...change });

export const useAccount = account.use;

const LIST_KEY = 'cooking-mama-list:';
const wait = (ms) => new Promise((resolve) => { setTimeout(resolve, ms); });

/* Loading from the server */

let visit = 0; // Goes up on every log in and log out, so late answers for someone else are dropped.
let changes = 0;
let waiting = 0;
let latestLoad = 0;
let lastLoadedAt = 0;
let wantedList = null;
let viewedDay = null;
let refreshTimer;
let unsentLogs = {};
let logTimer;
let queue = Promise.resolve();

const byDay = (rows, build) => {
  const days = {};
  for (const { day, ...row } of rows) days[day] = { ...days[day], ...build(row, day) };
  return days;
};

async function fetchEverything(userId, listId) {
  const get = (path) => api(userId, 'GET', path);
  const today = todayKey();
  const range = (day, before, after) => `from=${addDays(day, -before)}&to=${addDays(day, after)}`;
  const inList = listId ? `&family=${listId}` : '';

  const [me, families, recipes, groceries, meals, farMeals, logs, profile] = await Promise.all([
    get('/me'),
    get('/families'),
    get('/recipes'),
    get(`/groceries?${inList.slice(1)}`),
    get(`/meals?${range(today, 60, 120)}${inList}`),
    viewedDay ? get(`/meals?${range(viewedDay, 14, 14)}${inList}`) : [],
    get(`/nutrition/logs?${range(today, 180, 1)}`),
    get('/nutrition/profile'),
  ]);
  const news = await Promise.all(families.map(async (family) => {
    const edits = await get(`/activity?family=${family.id}`);
    return edits.filter((edit) => edit.isNew).map((edit) => ({ ...edit, familyId: family.id }));
  }));

  const photos = readPhotos(userId);
  return {
    me,
    data: {
      families,
      listId,
      news: news.flat(),
      recipes: recipes.map(({ saved, ...r }) => ({ ...r, favorite: saved, photo: photos[recipeKey(r.id)] || null })),
      groceries,
      meals: byDay([...meals, ...farMeals], ({ type, ...meal }, day) => ({
        [type]: { ...meal, photo: photos[mealKey(listId, day, type)] || photos[recipeKey(meal.recipeId)] || null },
      })),
      log: byDay(logs, (entry) => ({ ...entry, weight: entry.weight || 0 })),
      goals: { ...DEFAULT_GOALS, ...profile.goals, weight: profile.goalWeightLb ?? DEFAULT_GOALS.weight },
    },
  };
}

// Skips its result if anything changed while it was loading; the change starts another one.
async function refresh() {
  const { status, id: userId } = account.get();
  if (status !== 'in') return;
  const mine = { visit, changes, load: ++latestLoad };
  const isCurrent = () => mine.visit === visit && mine.load === latestLoad && mine.changes === changes && !waiting;
  try {
    const { me, data } = await fetchEverything(userId, wantedList);
    if (!isCurrent()) return;
    for (const [day, entry] of Object.entries(unsentLogs)) data.log[day] = { ...data.log[day], ...entry };
    showAccountData(connect(userId), data);
    lastLoadedAt = Date.now();
    patch({ name: me.name, ready: true, error: '' });
  } catch (error) {
    if (!isCurrent()) return;
    if (error.status === 404 && wantedList) {
      wantedList = null;
      notify("You're no longer in that family, so this is your personal list.");
      await refresh();
    } else if (error.status === 401) {
      notify('Please log in again.');
      await supabase.auth.signOut({ scope: 'local' });
    } else if (!account.get().ready) {
      patch({ error: error.message });
    }
  }
}

export function retry() {
  patch({ error: '' });
  return refresh();
}

function refreshSoon(delay = 1000) {
  clearTimeout(refreshTimer);
  refreshTimer = setTimeout(refresh, delay);
}

// Tapping quickly between pages doesn't need a new copy each time.
export function refreshNow() {
  if (account.get().ready && Date.now() - lastLoadedAt > 5000) refresh();
}

/* Sending changes */

async function callWithRetries(userId, myVisit, ...request) {
  for (let attempt = 0; ; attempt += 1) {
    try {
      return await api(userId, ...request);
    } catch (error) {
      if (!error.isTemporary || attempt === 3 || myVisit !== visit) throw error;
      await wait(1000 * 2 ** attempt);
    }
  }
}

// One at a time and in order, so quick edits to the same thing can't overtake each other.
function connect(userId) {
  const myVisit = visit;
  const send = (request) => {
    changes += 1;
    waiting += 1;
    queue = queue.then(async () => {
      if (myVisit !== visit) return;
      try {
        await request((...args) => callWithRetries(userId, myVisit, ...args));
      } catch (error) {
        if (myVisit !== visit) return;
        notify(`That change wasn't saved. ${error.message}`);
        // The screen still shows the lost change, so load what is really saved.
        if (error.isTemporary) patch({ ready: false, error: `${error.message} Your last change wasn't saved.` });
      } finally {
        if (myVisit === visit) {
          waiting -= 1;
          if (!waiting) refreshSoon();
        }
      }
    });
  };
  return {
    userId,
    send,
    // Typing a number changes it several times, so wait for a pause.
    queueLog(day, change) {
      changes += 1;
      unsentLogs = { ...unsentLogs, [day]: { ...unsentLogs[day], ...change } };
      clearTimeout(logTimer);
      logTimer = setTimeout(() => {
        sendLogs(send);
        refreshSoon();
      }, 700);
    },
  };
}

function sendLogs(send) {
  clearTimeout(logTimer);
  const logs = unsentLogs;
  unsentLogs = {};
  for (const [day, entry] of Object.entries(logs)) {
    const ready = cleanLog(entry);
    if (Object.keys(ready).length) send((call) => call('PATCH', `/nutrition/logs/${day}`, ready));
    // Keep a half-typed weight on screen instead of saving it.
    if (entry.weight && !isWeight(entry.weight)) unsentLogs[day] = { weight: entry.weight };
  }
}

const finishSending = async () => {
  const { status, id } = account.get();
  if (status === 'in') sendLogs(connect(id).send);
  await queue;
};

/* Moving browser data into the account */

async function moveIn(userId) {
  const data = readBrowser();
  const { recipeIds } = await callWithRetries(userId, visit, 'POST', '/me/import', toImport(data));

  const photos = {};
  for (const recipe of data.recipes) photos[recipeKey(recipeIds[recipe.id])] = recipe.photo;
  for (const [day, slots] of Object.entries(data.meals)) {
    for (const [type, meal] of Object.entries(slots)) photos[mealKey(null, day, type)] = meal.photo;
  }
  rememberPhotos(userId, { ...photos, ...readPhotos(userId) });

  if (data.goals.weight !== DEFAULT_GOALS.weight) {
    const profile = await callWithRetries(userId, visit, 'GET', '/nutrition/profile');
    const { goalWeightLb } = cleanGoals(data.goals);
    if (!profile.goalWeightLb && goalWeightLb) await callWithRetries(userId, visit, 'PATCH', '/nutrition/profile', { goalWeightLb });
  }
  // Only now is it safe to remove the browser's copy.
  clearBrowser();
}

export async function moveBrowserData() {
  await moveIn(account.get().id);
  await refresh();
}

/* Logging in and out */

function newVisit() {
  visit += 1;
  waiting = 0;
  queue = Promise.resolve();
  unsentLogs = {};
  clearTimeout(refreshTimer);
  clearTimeout(logTimer);
  return visit;
}

async function start(user) {
  const myVisit = newVisit();
  viewedDay = null;
  wantedList = localStorage.getItem(LIST_KEY + user.id) || null;
  account.set({ ...OUT, status: 'in', id: user.id, email: user.email, ready: false, recovering: account.get().recovering });
  showAccountData(connect(user.id));

  // With nothing to move, forget the sign-up, so data someone saves here later isn't taken.
  const justSignedUp = isMarkedFor(user.email);
  if (justSignedUp && !hasBrowserData()) clearSignupMark();
  else if (justSignedUp) {
    try {
      await moveIn(user.id);
      if (myVisit === visit) notify('Welcome! Everything saved in this browser is now in your account.');
    } catch (error) {
      if (myVisit === visit) {
        notify(`Your saved recipes haven't moved yet, but they're safe in this browser. Try again from Account. ${error.message}`);
      }
    }
  }
  if (myVisit === visit) await refresh();
}

function stop() {
  newVisit();
  account.set(OUT);
  showBrowserData();
}

supabase?.auth.onAuthStateChange((event, session) => {
  // Supabase must finish this callback before it can be used again, so do the work afterwards.
  setTimeout(() => {
    if (event === 'PASSWORD_RECOVERY') patch({ recovering: true });
    const { status, id } = account.get();
    if (session && session.user.id !== id) start(session.user);
    else if (!session && status !== 'out') stop();
  }, 0);
});

if (linkError) notify('That email link has expired or was already used. Log in, or ask for a new link.');

document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') refreshNow();
  else if (account.get().status === 'in') sendLogs(connect(account.get().id).send);
});
window.addEventListener('online', refreshNow);
// Asks before closing the page while a change is still being saved.
window.addEventListener('beforeunload', (event) => {
  if (waiting || Object.keys(unsentLogs).length) event.preventDefault();
});

const AUTH_ERRORS = {
  invalid_credentials: "That email and password don't match. Check both and try again.",
  email_not_confirmed: 'Confirm your email first. Look for the link we sent you.',
  user_already_exists: 'You already have an account with this email. Log in instead.',
  email_exists: 'You already have an account with this email. Log in instead.',
  weak_password: 'Choose a stronger password: longer, with letters and numbers.',
  same_password: 'Choose a password you haven\u2019t used here before.',
  email_address_invalid: "That email address can't be used. Check it for typos.",
  email_address_not_authorized: "Cooking Mama can't email this address yet. An email service still needs to be connected.",
  over_email_send_rate_limit: 'Too many emails were sent recently. Wait an hour and try again.',
  over_request_rate_limit: 'Too many tries. Wait a few minutes and try again.',
  signup_disabled: 'New accounts are turned off right now.',
};

async function auth(request) {
  if (!supabase) throw new ApiError(0, "Accounts aren't set up on this site yet.");
  const { data, error } = await request;
  if (!error) return data;
  if (error.name === 'AuthRetryableFetchError') throw new ApiError(0, "Can't reach the sign-in service. Check your connection and try again.");
  throw new ApiError(error.status, AUTH_ERRORS[error.code] || error.message);
}

const home = () => `${window.location.origin}/`;

// Returns true if they still need to confirm their email.
export async function signUp({ name, email, password }) {
  const data = await auth(supabase?.auth.signUp({
    email, password, options: { data: { display_name: name }, emailRedirectTo: home() },
  }));
  if (!data.session) {
    markForSignup(email);
    return true;
  }
  // If the project ever stops asking for confirmation, they are logged in already.
  if (hasBrowserData()) await moveIn(data.user.id);
  refreshSoon(0);
  return false;
}

export const resendConfirmation = (email) => auth(
  supabase?.auth.resend({ type: 'signup', email, options: { emailRedirectTo: home() } }));
export const logIn = (email, password) => auth(supabase?.auth.signInWithPassword({ email, password }));
export const sendPasswordReset = (email) => auth(
  supabase?.auth.resetPasswordForEmail(email, { redirectTo: `${home()}reset-password` }));

export async function changePassword(password) {
  await auth(supabase?.auth.updateUser({ password }));
  patch({ recovering: false });
}

export async function logOut() {
  await finishSending();
  await auth(supabase.auth.signOut({ scope: 'local' }));
}

/* Lists and families */

export async function showList(listId) {
  const { id } = account.get();
  wantedList = listId;
  if (listId) localStorage.setItem(LIST_KEY + id, listId);
  else localStorage.removeItem(LIST_KEY + id);
  await finishSending();
  await refresh();
}

// Lets the planner look further ahead or back than what is normally loaded.
export function viewDay(day) {
  const today = todayKey();
  const next = day < addDays(today, -45) || day > addDays(today, 105) ? day : null;
  if (next === viewedDay) return;
  viewedDay = next;
  if (next && account.get().ready) refresh();
}

export function dismissNews(ids) {
  const { news } = getState();
  const seen = news.filter((edit) => ids.includes(edit.id));
  const { id } = account.get();
  showAccountData(connect(id), { ...getState(), news: news.filter((edit) => !ids.includes(edit.id)) });
  const newest = new Map();
  for (const { familyId, area, id: editId } of seen) {
    const key = `${familyId} ${area}`;
    newest.set(key, Math.max(newest.get(key) || 0, editId));
  }
  for (const [key, lastId] of newest) {
    const [familyId, area] = key.split(' ');
    connect(id).send((call) => call('POST', `/activity/seen?family=${familyId}`, { area, lastId }));
  }
}

const request = (...args) => api(account.get().id, ...args);

export async function createFamily(name) {
  const family = await request('POST', '/families', { name });
  await showList(family.id);
  return family;
}

export async function joinFamily(code) {
  const family = await request('POST', '/families/join', { code });
  await showList(family.id);
  return family;
}

export async function replaceFamilyCode(familyId) {
  await request('POST', `/families/${familyId}/code`);
  await refresh();
}

export async function removeFromFamily(familyId, memberId) {
  await finishSending();
  await request('DELETE', `/families/${familyId}/members/${memberId}`);
  if (memberId === account.get().id && wantedList === familyId) await showList(null);
  else await refresh();
}

export async function rename(name) {
  await request('PATCH', '/me', { name });
  await refresh();
}
