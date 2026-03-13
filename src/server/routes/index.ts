// src/server/routes/index.ts

import { Router } from 'express';
import { requireAuth } from '../middleware/auth';
import { authRouter } from './auth.routes';
import { settingsRouter } from './settings.routes';

export const router = Router();

// Public routes
router.use('/auth', authRouter);

// All routes below require authentication
router.use(requireAuth);

router.use('/settings', settingsRouter);

// ✏️ Register resource routes here:
// import { productsRouter } from './products.routes';
// router.use('/products', productsRouter);
