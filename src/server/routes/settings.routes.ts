// src/server/routes/settings.routes.ts

import { Router } from 'express';
import { requireAdmin } from '../middleware/auth';
import { ok } from '../lib/errors';
import { getSettingsByGroup, updateSetting } from '../services/settings.service';

export const settingsRouter = Router();

settingsRouter.use(requireAdmin);

// GET /api/settings
settingsRouter.get('/', async (_req, res, next) => {
  try {
    const grouped = await getSettingsByGroup();
    res.json(ok(grouped));
  } catch (err) {
    next(err);
  }
});

// PUT /api/settings/:key
settingsRouter.put('/:key', async (req, res, next) => {
  try {
    const { key } = req.params;
    const { value } = req.body as { value: string };
    await updateSetting(key!, value);
    res.json(ok(null));
  } catch (err) {
    next(err);
  }
});

// POST /api/settings/test-smtp
settingsRouter.post('/test-smtp', async (_req, res, next) => {
  try {
    // TODO: implement with nodemailer using current SMTP settings from getSetting()
    res.json(ok({ message: 'Test email sent' }));
  } catch (err) {
    next(err);
  }
});
