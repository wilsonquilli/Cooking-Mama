import { createRemoteJWKSet, jwtVerify } from 'jose';
import { HttpError } from './errors.js';

// Supabase signs people in; here we only check that the token it issued is genuine.
export function createVerifier(supabaseUrl) {
  const issuer = `${supabaseUrl.replace(/\/$/, '')}/auth/v1`;
  const keys = createRemoteJWKSet(new URL(`${issuer}/.well-known/jwks.json`));
  return async (token) => {
    const { payload } = await jwtVerify(token, keys, {
      issuer,
      audience: 'authenticated',
      algorithms: ['ES256', 'RS256', 'EdDSA'],
    });
    return payload.sub;
  };
}

export function requireUser(db, verifyToken) {
  return async (req, res, next) => {
    const token = req.get('authorization')?.match(/^Bearer (.+)$/i)?.[1];
    if (!token) throw new HttpError(401, 'Please log in.');

    let userId;
    try {
      userId = await verifyToken(token);
    } catch (error) {
      // Network trouble reaching Supabase is our problem, not a bad login.
      if (!error.code?.startsWith('ERR_J') || ['ERR_JWKS_TIMEOUT', 'ERR_JOSE_GENERIC'].includes(error.code)) throw error;
      throw new HttpError(401, 'Your session has expired. Please log in again.');
    }

    const [me] = await db.query(
      `select p.id, p.display_name as name,
         array(select m.family_id from family_members m where m.user_id = p.id) as "familyIds"
       from profiles p where p.id = $1`,
      [userId],
    );
    if (!me) throw new HttpError(401, 'This account no longer exists.');
    req.me = me;
    next();
  };
}
