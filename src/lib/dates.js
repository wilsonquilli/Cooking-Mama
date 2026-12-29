// Dates are stored as local "YYYY-MM-DD" keys so a meal stays on its day in any time zone.
export function toKey(date) {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

export function fromKey(key) {
  const [year, month, day] = key.split('-').map(Number);
  return new Date(year, month - 1, day);
}

export function isKey(value) {
  return /^\d{4}-\d{2}-\d{2}$/.test(value || '') && toKey(fromKey(value)) === value;
}

export function addDays(key, amount) {
  const date = fromKey(key);
  date.setDate(date.getDate() + amount);
  return toKey(date);
}

export const todayKey = () => toKey(new Date());

export function weekOf(key) {
  const sunday = addDays(key, -fromKey(key).getDay());
  return Array.from({ length: 7 }, (_, i) => addDays(sunday, i));
}

export function formatDay(key, options) {
  return fromKey(key).toLocaleDateString(undefined, options);
}
