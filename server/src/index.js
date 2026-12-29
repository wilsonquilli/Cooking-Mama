import { createApp } from './app.js';
import { createVerifier } from './auth.js';
import { connect } from './db.js';

for (const name of ['SUPABASE_URL', 'DATABASE_URL', 'ALLOWED_ORIGINS']) {
  if (!process.env[name]) {
    console.error(`Missing ${name}. See docs/Deployment.md.`);
    process.exit(1);
  }
}

const db = connect(process.env.DATABASE_URL, process.env.DATABASE_CA_CERT);
const app = createApp({
  db,
  verifyToken: createVerifier(process.env.SUPABASE_URL),
  origins: process.env.ALLOWED_ORIGINS.split(',').map((origin) => origin.trim()),
});

const port = process.env.PORT || 5001;
const server = app.listen(port, () => console.log(`Cooking Mama server on port ${port}`));

process.on('SIGTERM', () => server.close(() => db.close()));
