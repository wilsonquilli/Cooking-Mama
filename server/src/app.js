import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { rateLimit } from 'express-rate-limit';
import { requireUser } from './auth.js';
import { handleError, notFound } from './errors.js';
import { accountRoutes } from './routes/account.js';
import { activityRoutes } from './routes/activity.js';
import { familyRoutes } from './routes/families.js';
import { groceryRoutes } from './routes/groceries.js';
import { importRoutes } from './routes/import.js';
import { mealRoutes } from './routes/meals.js';
import { nutritionRoutes } from './routes/nutrition.js';
import { recipeRoutes } from './routes/recipes.js';

export function createApp({ db, verifyToken, origins }) {
  const app = express();
  app.use(helmet());
  app.use(cors({ origin: origins }));

  app.get('/health', (req, res) => res.json({ ok: true }));

  app.use(requireUser(db, verifyToken));
  app.use(rateLimit({
    windowMs: 60_000,
    limit: 300,
    keyGenerator: (req) => req.me.id,
    message: { error: 'Too many requests. Wait a minute and try again.' },
  }));

  app.use('/me/import', express.json({ limit: '5mb' }), importRoutes(db));
  app.use(express.json({ limit: '200kb' }));
  app.use('/me', accountRoutes(db));
  app.use('/families', familyRoutes(db));
  app.use('/recipes', recipeRoutes(db));
  app.use('/meals', mealRoutes(db));
  app.use('/groceries', groceryRoutes(db));
  app.use('/activity', activityRoutes(db));
  app.use('/nutrition', nutritionRoutes(db));

  app.use(() => { throw notFound('Page'); });
  app.use(handleError);
  return app;
}
