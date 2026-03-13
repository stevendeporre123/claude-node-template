// src/server/middleware/auth.ts

import { Request, Response, NextFunction } from 'express';

// Extend express-session with our session shape
declare module 'express-session' {
  interface SessionData {
    userId: number;
    username: string;
    role: 'admin' | 'user';
  }
}

export function requireAuth(req: Request, res: Response, next: NextFunction) {
  if (!req.session.userId) {
    return res.status(401).json({ error: { message: 'Unauthorized', code: 'UNAUTHORIZED' } });
  }
  next();
}

export function requireAdmin(req: Request, res: Response, next: NextFunction) {
  if (!req.session.userId) {
    return res.status(401).json({ error: { message: 'Unauthorized', code: 'UNAUTHORIZED' } });
  }
  if (req.session.role !== 'admin') {
    return res.status(403).json({ error: { message: 'Forbidden', code: 'FORBIDDEN' } });
  }
  next();
}
