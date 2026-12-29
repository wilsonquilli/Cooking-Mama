import { z } from 'zod';

export const MAX_FAMILIES = 3;

export const text = (max) => z.string().trim().min(1, 'This is required.').max(max, `Keep this under ${max} characters.`);
export const id = z.uuid('That id is not valid.');
export const day = z.iso.date('Use a date like 2027-01-31.');
export const calories = z.number().int().min(0).max(100_000).nullable();

export const dayRange = z.object({ from: day, to: day }).refine(
  ({ from, to }) => from <= to && (Date.parse(to) - Date.parse(from)) / 86_400_000 <= 370,
  'Ask for a range of up to a year, earliest day first.',
);

// Turns a validated change into "column = $n" pairs. Names come from `columns`, never the request.
export function toUpdate(change, columns, startAt) {
  const keys = Object.keys(columns).filter((key) => change[key] !== undefined);
  return {
    keys,
    sets: keys.map((key, i) => `${columns[key]} = $${startAt + i}`),
    values: keys.map((key) => change[key]),
  };
}
