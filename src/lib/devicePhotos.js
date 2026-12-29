// Photos stay on this device for now. For accounts, this remembers which photo belongs to
// which recipe or meal, since the server doesn't store photos yet.
const PREFIX = 'cooking-mama-photos:';

export const recipeKey = (id) => `recipe:${id}`;
export const mealKey = (listId, day, type) => `meal:${listId || 'personal'}:${day}:${type}`;

export function readPhotos(userId) {
  try {
    return JSON.parse(localStorage.getItem(PREFIX + userId)) || {};
  } catch {
    return {};
  }
}

export function rememberPhotos(userId, changes) {
  const photos = { ...readPhotos(userId), ...changes };
  for (const key of Object.keys(photos)) if (!photos[key]) delete photos[key];
  try {
    localStorage.setItem(PREFIX + userId, JSON.stringify(photos));
  } catch {
    // Storage is full or blocked. The recipe itself is still saved to the account.
  }
}

export function allAccountPhotos() {
  return Object.keys(localStorage)
    .filter((key) => key.startsWith(PREFIX))
    .flatMap((key) => Object.values(readPhotos(key.slice(PREFIX.length))));
}
