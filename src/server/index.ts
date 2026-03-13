// src/server/index.ts

import express from 'express';
import session from 'express-session';
import path from 'path';
import { config } from './config';
import { router } from './routes';
import { errorHandler } from './middleware/errorHandler';
import { loadSettings, seedDefaultSettings } from './services/settings.service';
import { prisma } from './lib/prisma';
import bcrypt from 'bcryptjs';

async function seedAdminUser() {
  const count = await prisma.user.count();
  if (count > 0) return;
  const password = await bcrypt.hash('admin', 12);
  await prisma.user.create({ data: { username: 'admin', password, role: 'admin' } });
  console.log('[seed] Created default admin user (username: admin, password: admin)');
  console.log('[seed] ⚠️  Change the password immediately after first login.');
}

// connect-sqlite3 has no types — require() is the pragmatic solution
// eslint-disable-next-line @typescript-eslint/no-require-imports
const SQLiteStore = require('connect-sqlite3')(session);

const app = express();

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use(
  session({
    secret: config.sessionSecret,
    resave: false,
    saveUninitialized: false,
    store: new SQLiteStore({ db: 'sessions.db', dir: './data' }),
    cookie: {
      secure: config.nodeEnv === 'production',
      httpOnly: true,
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
    },
  })
);

app.use('/api', router);

// Serve Vite build in production
if (config.nodeEnv === 'production') {
  const clientDist = path.join(__dirname, '../../client');
  app.use(express.static(clientDist));
  app.get('*', (_req, res) => {
    res.sendFile(path.join(clientDist, 'index.html'));
  });
}

app.use(errorHandler);

async function start() {
  await seedAdminUser();
  await seedDefaultSettings();
  await loadSettings();

  app.listen(config.port, () => {
    console.log(`[server] Running on http://localhost:${config.port}`);
  });
}

start().catch(console.error);
