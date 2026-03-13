// src/server/routes/auth.routes.ts

import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { ok, fail, AppError } from '../lib/errors';
import { requireAdmin } from '../middleware/auth';
import { validate } from '../middleware/validate';

export const authRouter = Router();

const loginSchema = z.object({
  username: z.string().min(1),
  password: z.string().min(1),
});

const createUserSchema = z.object({
  username: z.string().min(3).max(50),
  password: z.string().min(8),
  role: z.enum(['admin', 'user']).default('user'),
});

// POST /api/auth/login
authRouter.post('/login', validate(loginSchema), async (req, res, next) => {
  try {
    const { username, password } = req.body as z.infer<typeof loginSchema>;
    const user = await prisma.user.findUnique({ where: { username } });

    if (!user || !(await bcrypt.compare(password, user.password))) {
      throw new AppError('Invalid username or password', 'INVALID_CREDENTIALS', 401);
    }

    req.session.userId = user.id;
    req.session.username = user.username;
    req.session.role = user.role as 'admin' | 'user';

    res.json(ok({ username: user.username, role: user.role }));
  } catch (err) {
    next(err);
  }
});

// POST /api/auth/logout
authRouter.post('/logout', (req, res, next) => {
  req.session.destroy((err) => {
    if (err) return next(err);
    res.json(ok(null));
  });
});

// GET /api/auth/me
authRouter.get('/me', (req, res) => {
  if (!req.session.userId) {
    return res.status(401).json(fail('Unauthorized', 'UNAUTHORIZED'));
  }
  res.json(ok({ username: req.session.username, role: req.session.role }));
});

// GET /api/auth/users — admin only
authRouter.get('/users', requireAdmin, async (_req, res, next) => {
  try {
    const users = await prisma.user.findMany({
      select: { id: true, username: true, role: true, createdAt: true },
      orderBy: { createdAt: 'asc' },
    });
    res.json(ok(users));
  } catch (err) {
    next(err);
  }
});

// POST /api/auth/users — admin only
authRouter.post('/users', requireAdmin, validate(createUserSchema), async (req, res, next) => {
  try {
    const { username, password, role } = req.body as z.infer<typeof createUserSchema>;
    const existing = await prisma.user.findUnique({ where: { username } });
    if (existing) throw new AppError('Username already taken', 'CONFLICT', 409);

    const hashed = await bcrypt.hash(password, 12);
    const user = await prisma.user.create({
      data: { username, password: hashed, role },
      select: { id: true, username: true, role: true },
    });
    res.status(201).json(ok(user));
  } catch (err) {
    next(err);
  }
});

// PATCH /api/auth/users/:id — admin only
authRouter.patch('/users/:id', requireAdmin, async (req, res, next) => {
  try {
    const id = parseInt(req.params.id ?? '', 10);
    const { role } = req.body as { role: string };
    const user = await prisma.user.update({
      where: { id },
      data: { role },
      select: { id: true, username: true, role: true },
    });
    res.json(ok(user));
  } catch (err) {
    next(err);
  }
});

// DELETE /api/auth/users/:id — admin only
authRouter.delete('/users/:id', requireAdmin, async (req, res, next) => {
  try {
    const id = parseInt(req.params.id ?? '', 10);
    await prisma.user.delete({ where: { id } });
    res.json(ok(null));
  } catch (err) {
    next(err);
  }
});
