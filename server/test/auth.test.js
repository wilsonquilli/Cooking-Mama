import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { after, before, test } from 'node:test';
import { SignJWT, exportJWK, generateKeyPair } from 'jose';
import { createVerifier } from '../src/auth.js';
import { startApp } from './helpers.js';

let app; let keyServer; let url; let keys;
before(async () => {
  app = await startApp();
  keys = await generateKeyPair('ES256');
  const jwk = { ...(await exportJWK(keys.publicKey)), kid: 'one', alg: 'ES256' };
  keyServer = createServer((req, res) => res.setHeader('content-type', 'application/json').end(JSON.stringify({ keys: [jwk] })));
  await new Promise((resolve) => { keyServer.listen(0, resolve); });
  url = `http://localhost:${keyServer.address().port}`;
});
after(async () => { keyServer.close(); keyServer.closeAllConnections(); await app.close(); });

const sign = ({ key = keys.privateKey, issuer = `${url}/auth/v1`, audience = 'authenticated', expires = '1h' } = {}) =>
  new SignJWT({}).setProtectedHeader({ alg: 'ES256', kid: 'one' }).setSubject('user-1')
    .setIssuer(issuer).setAudience(audience).setExpirationTime(expires).sign(key);

test('accepts a genuine Supabase token', async () => {
  assert.equal(await createVerifier(url)(await sign()), 'user-1');
});

test('rejects expired, forged and misdirected tokens', async () => {
  const verify = createVerifier(url);
  const other = await generateKeyPair('ES256');
  await assert.rejects(verify(await sign({ expires: '-1h' })));
  await assert.rejects(verify(await sign({ key: other.privateKey })));
  await assert.rejects(verify(await sign({ issuer: 'https://evil.example/auth/v1' })));
  await assert.rejects(verify(await sign({ audience: 'anon' })));
});

test('only the health check works without logging in', async () => {
  assert.equal((await fetch(`${app.base}/health`)).status, 200);
  for (const path of ['/me', '/families', '/recipes', '/recipes/public', '/meals', '/groceries', '/activity', '/nutrition/plan', '/me/import']) {
    assert.equal((await fetch(app.base + path)).status, 401, path);
  }
});

test('sign-up creates a profile and the name can change', async () => {
  const brenda = await app.signUp('Brenda');
  assert.equal((await brenda('GET', '/me')).body.name, 'Brenda');
  assert.equal((await brenda('PATCH', '/me', { name: ' Bren ' })).body.name, 'Bren');
  assert.equal((await brenda('PATCH', '/me', { name: ' ' })).status, 400);
});

test('every table blocks the public Supabase key', async () => {
  const open = await app.db.query(`select relname from pg_class
    where relnamespace = 'public'::regnamespace and relkind = 'r' and not relrowsecurity`);
  assert.deepEqual(open, []);
});
