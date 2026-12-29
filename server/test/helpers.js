import { randomUUID } from 'node:crypto';
import { readFile, readdir } from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';
import { createApp } from '../src/app.js';

const MIGRATIONS = new URL('../../supabase/migrations/', import.meta.url);

// Runs the real app and schema against an in-memory Postgres. Tokens are just user ids here;
// auth.test.js covers real token checks.
export async function startApp({ verifyToken = async (token) => token, port = 0, origins = ['http://localhost:5173'] } = {}) {
  const pglite = new PGlite();
  await pglite.exec(`create schema auth;
    create table auth.users (id uuid primary key, email text, raw_user_meta_data jsonb);`);
  for (const file of (await readdir(MIGRATIONS)).sort()) {
    await pglite.exec(await readFile(new URL(file, MIGRATIONS), 'utf8'));
  }

  const wrap = (client) => ({ query: async (sql, params) => (await client.query(sql, params)).rows });
  const db = { ...wrap(pglite), transaction: (work) => pglite.transaction((tx) => work(wrap(tx))) };
  const app = createApp({ db, verifyToken, origins });
  const server = await new Promise((resolve) => { const s = app.listen(port, () => resolve(s)); });
  const base = `http://localhost:${server.address().port}`;

  // Signs someone up and returns a function that makes requests as them.
  const signUp = async (name) => {
    const id = randomUUID();
    await db.query('insert into auth.users values ($1, $2, $3)',
      [id, `${name.toLowerCase()}@example.com`, JSON.stringify({ display_name: name })]);
    const call = async (method, path, body) => {
      const response = await fetch(base + path, {
        method,
        headers: { authorization: `Bearer ${id}`, 'content-type': 'application/json' },
        body: body && JSON.stringify(body),
      });
      const text = await response.text();
      return { status: response.status, body: text ? JSON.parse(text) : null };
    };
    return Object.assign(call, { id });
  };

  const makeFamily = async (...names) => {
    const [owner, ...others] = await Promise.all(names.map(signUp));
    const { body: family } = await owner('POST', '/families', { name: 'Quilli' });
    for (const member of others) await member('POST', '/families/join', { code: family.code });
    // The last item is the family, with a helper that adds it to a request path.
    const inFamily = (path) => `${path}${path.includes('?') ? '&' : '?'}family=${family.id}`;
    return [owner, ...others, { ...family, inFamily }];
  };

  const close = async () => {
    await new Promise((resolve) => { server.close(resolve); server.closeAllConnections(); });
    await pglite.close();
  };
  return { db, base, signUp, makeFamily, close };
}

export const RICE = { title: 'Rice', ingredients: ['2 cups rice'], steps: [{ text: 'Cook rice', minutes: 20 }] };
