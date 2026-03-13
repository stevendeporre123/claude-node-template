// src/server/config.ts

export const config = {
  port: parseInt(process.env.PORT ?? '3000', 10),
  nodeEnv: process.env.NODE_ENV ?? 'development',
  sessionSecret: process.env.SESSION_SECRET ?? 'dev-secret-change-me',
  databaseUrl: process.env.DATABASE_URL ?? 'file:./data/app.db',
};
