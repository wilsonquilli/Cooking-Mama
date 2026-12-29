// Run with "npm run check". Tests the Supabase settings in .env and explains any problem.
import { connect } from './db.js';

const TABLES = ['profiles', 'families', 'family_members', 'recipes', 'recipe_families', 'saved_recipes', 'meals',
  'groceries', 'activity', 'activity_seen', 'nutrition_profiles', 'daily_logs'];

let problems = 0;
const pass = (message) => console.log(`  OK       ${message}`);
const fail = (message) => { problems += 1; console.log(`  PROBLEM  ${message}`); };

async function checkSignIn(url) {
  if (!/^https:\/\/[a-z0-9]+\.supabase\.co\/?$/.test(url ?? '')) {
    return fail('SUPABASE_URL should look like https://abcdefgh.supabase.co');
  }
  try {
    const response = await fetch(`${url.replace(/\/$/, '')}/auth/v1/.well-known/jwks.json`, { signal: AbortSignal.timeout(10_000) });
    if (!response.ok) return fail(`Supabase answered with error ${response.status}. Check SUPABASE_URL.`);
    const { keys } = await response.json();
    if (!keys?.length) return fail('This project has no JWT signing keys. Turn them on in Supabase under Settings > JWT Keys.');
    return pass('Sign-in: found the project and its signing keys.');
  } catch {
    return fail('Could not reach SUPABASE_URL. Check the address and your internet connection.');
  }
}

function explain(error) {
  if (error.code === '28P01' || /password authentication|tenant or user not found/i.test(error.message)) {
    return 'The database refused the login. Check the password and the postgres.PROJECT part of DATABASE_URL.';
  }
  if (['ENOTFOUND', 'EHOSTUNREACH', 'ENETUNREACH'].includes(error.code)) {
    return 'Could not find the database. Copy the Session pooler address from Connect in Supabase.';
  }
  return `Could not connect to the database: ${error.message || error.code}`;
}

async function checkDatabase(address) {
  let host;
  try { host = new URL(address).hostname; } catch {
    return fail('DATABASE_URL is missing or not valid. If your password has symbols, use one with only letters and numbers.');
  }
  if (/YOUR-/.test(address)) return fail('DATABASE_URL still has a YOUR-... placeholder in it.');
  if (/^db\./.test(host)) return fail('DATABASE_URL is the direct address. Use the Session pooler one, or Render will not connect.');

  const db = connect(address, process.env.DATABASE_CA_CERT);
  try {
    const found = await db.query(
      `select relname as name, relrowsecurity as locked from pg_class
       where relnamespace = 'public'::regnamespace and relkind = 'r' and relname = any($1::text[])`, [TABLES]);
    pass('Database: connected.');
    const missing = TABLES.filter((table) => !found.some((f) => f.name === table));
    if (missing.length) return fail(`Missing tables: ${missing.join(', ')}. Run the file in supabase/migrations in the SQL Editor.`);
    const unlocked = found.filter((f) => !f.locked).map((f) => f.name);
    if (unlocked.length) return fail(`Row Level Security is off for: ${unlocked.join(', ')}.`);
    return pass(`Database: all ${TABLES.length} tables are there and locked to the public.`);
  } catch (error) {
    return fail(explain(error));
  } finally {
    await db.close();
  }
}

console.log('Checking your Supabase link...');
await checkSignIn(process.env.SUPABASE_URL);
await checkDatabase(process.env.DATABASE_URL);
console.log(problems ? '\nFix the problem above, save .env, and run this again.' : '\nEverything is linked.');
process.exitCode = problems ? 1 : 0;
