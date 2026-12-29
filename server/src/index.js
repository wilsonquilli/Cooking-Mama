import { createApp } from './app.js';
import { createVerifier } from './auth.js';
import { connect } from './db.js';

function stop(message) {
  console.error(message);
  process.exit(1);
}

// Settings copied from a .env file into Render can keep their quote marks, so drop them.
function setting(name) {
  return (process.env[name] || '').trim().replace(/^(["'])([\s\S]*)\1$/, '$2').trim();
}

for (const name of ['SUPABASE_URL', 'DATABASE_URL', 'ALLOWED_ORIGINS']) {
  if (!setting(name)) stop(`Missing ${name}. See docs/Deployment.md.`);
}
// Checked here because the built-in error would print the address, password included.
for (const name of ['SUPABASE_URL', 'DATABASE_URL']) {
  if (!URL.canParse(setting(name))) stop(`${name} is not a valid address. See docs/Deployment.md.`);
}

const db = connect(setting('DATABASE_URL'), setting('DATABASE_CA_CERT'));
const app = createApp({
  db,
  verifyToken: createVerifier(setting('SUPABASE_URL')),
  origins: setting('ALLOWED_ORIGINS').split(',').map((origin) => origin.trim()),
});

const port = process.env.PORT || 5001;
const server = app.listen(port, () => console.log(`Cooking Mama server on port ${port}`));

process.on('SIGTERM', () => server.close(() => db.close()));
