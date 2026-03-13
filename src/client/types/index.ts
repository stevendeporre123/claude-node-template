// src/client/types/index.ts
// Shared TypeScript types used across the client.

export type UserRole = 'admin' | 'user';

export interface SessionUser {
  username: string;
  role: UserRole;
}

export interface ApiMeta {
  total?: number;
  page?: number;
  [key: string]: unknown;
}
