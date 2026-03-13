// src/server/lib/errors.ts

export class AppError extends Error {
  constructor(
    message: string,
    public code: string = 'INTERNAL_ERROR',
    public statusCode: number = 500
  ) {
    super(message);
    this.name = 'AppError';
  }
}

export const ok = <T>(data: T, meta?: Record<string, unknown>) => ({ data, meta });

export const fail = (message: string, code = 'INTERNAL_ERROR', details?: unknown) => ({
  error: { message, code, details },
});
