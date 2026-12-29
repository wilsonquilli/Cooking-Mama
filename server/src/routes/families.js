import { randomInt } from 'node:crypto';
import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { z } from 'zod';
import { logActivity } from '../activity.js';
import { HttpError, notFound } from '../errors.js';
import { MAX_FAMILIES, id, text } from '../validation.js';

// No 0/O or 1/I/L, so codes are easy to read aloud. About 850 billion combinations.
const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const newCode = () => Array.from({ length: 8 }, () => ALPHABET[randomInt(ALPHABET.length)]).join('');

async function addMember(tx, me, familyId) {
  // Locking the profile makes joins take turns, so two at once can't slip past the limit.
  await tx.query('select id from profiles where id = $1 for update', [me.id]);
  const current = await tx.query('select family_id as id from family_members where user_id = $1', [me.id]);
  if (current.some((family) => family.id === familyId)) throw new HttpError(409, 'You are already in this family.');
  if (current.length >= MAX_FAMILIES) {
    throw new HttpError(409, `You can be in up to ${MAX_FAMILIES} families. Leave one before joining another.`);
  }
  await tx.query('insert into family_members (user_id, family_id) values ($1, $2)', [me.id, familyId]);
}

export function familyRoutes(db) {
  const router = Router();

  const getFamilies = (familyIds) => db.query(
    `select f.id, f.name, f.code, f.head_id as "headOfHouseholdId",
       (select json_agg(json_build_object(
           'id', p.id, 'name', p.display_name, 'joinedAt', m.joined_at, 'isHeadOfHousehold', p.id = f.head_id
         ) order by m.joined_at, p.id)
        from family_members m join profiles p on p.id = m.user_id where m.family_id = f.id) as members
     from families f where f.id = any($1::uuid[]) order by f.created_at, f.id`, [familyIds]);

  const getFamily = async (familyId) => {
    const [family] = await getFamilies([familyId]);
    if (!family) throw notFound('Family');
    return family;
  };

  const requireMember = (req) => {
    const familyId = id.parse(req.params.id);
    if (!req.me.familyIds.includes(familyId)) throw notFound('Family');
    return familyId;
  };

  const requireHead = async (me, familyId) => {
    const family = await getFamily(familyId);
    if (family.headOfHouseholdId !== me.id) {
      throw new HttpError(403, 'Only the Head of Household can do that.');
    }
  };

  router.get('/', async (req, res) => {
    res.json(await getFamilies(req.me.familyIds));
  });

  router.post('/', async (req, res) => {
    const { name } = z.object({ name: text(60) }).parse(req.body);
    const familyId = await db.transaction(async (tx) => {
      const [family] = await tx.query(
        'insert into families (name, code, head_id) values ($1, $2, $3) returning id', [name, newCode(), req.me.id]);
      await addMember(tx, req.me, family.id);
      await logActivity(tx, req.me, family.id, 'family', [{ message: `created ${name}` }]);
      return family.id;
    });
    res.status(201).json(await getFamily(familyId));
  });

  // Slows down anyone trying to guess codes.
  const joinLimit = rateLimit({
    windowMs: 15 * 60_000,
    limit: 10,
    skipSuccessfulRequests: true,
    keyGenerator: (req) => req.me.id,
    message: { error: 'Too many tries. Wait 15 minutes and check the code with your family.' },
  });

  router.post('/join', joinLimit, async (req, res) => {
    const { code } = z.object({ code: text(20) }).parse(req.body);
    const familyId = await db.transaction(async (tx) => {
      // The lock keeps the family from being deleted while someone is joining it.
      const [family] = await tx.query(
        'select id from families where code = $1 for key share', [code.toUpperCase().replace(/[^A-Z0-9]/g, '')]);
      if (!family) throw new HttpError(404, 'No family uses that code. Check it and try again.');
      await addMember(tx, req.me, family.id);
      await logActivity(tx, req.me, family.id, 'family', [{ message: 'joined the family' }]);
      return family.id;
    });
    res.json(await getFamily(familyId));
  });

  router.get('/:id', async (req, res) => {
    res.json(await getFamily(requireMember(req)));
  });

  router.post('/:id/code', async (req, res) => {
    const familyId = requireMember(req);
    await requireHead(req.me, familyId);
    await db.query('update families set code = $2 where id = $1', [familyId, newCode()]);
    res.json(await getFamily(familyId));
  });

  // Leave, or remove someone if you are the Head of Household. A database trigger does the rest.
  router.delete('/:id/members/:memberId', async (req, res) => {
    const familyId = requireMember(req);
    const memberId = id.parse(req.params.memberId);
    if (memberId !== req.me.id) await requireHead(req.me, familyId);
    await db.transaction(async (tx) => {
      const [member] = await tx.query(
        `delete from family_members m using profiles p
         where m.user_id = $1 and m.family_id = $2 and p.id = m.user_id returning p.display_name as name`,
        [memberId, familyId]);
      if (!member) throw notFound('Family member');
      const [family] = await tx.query('select id from families where id = $1', [familyId]);
      const message = memberId === req.me.id ? 'left the family' : `removed ${member.name} from the family`;
      if (family) await logActivity(tx, req.me, familyId, 'family', [{ message }]);
    });
    res.status(204).end();
  });

  return router;
}
