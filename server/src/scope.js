import { notFound } from './errors.js';
import { id } from './validation.js';

// Meals and groceries belong to one list at a time: a family's, chosen with ?family=<id>,
// or the signed-in person's own when that is left out.
export function requireScope(req, res, next) {
  const familyId = id.optional().parse(req.query.family) ?? null;
  if (familyId && !req.me.familyIds.includes(familyId)) throw notFound('Family');
  req.scope = { id: familyId ?? req.me.id, familyId, userId: familyId ? null : req.me.id };
  next();
}
