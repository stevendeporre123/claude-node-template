// src/server/services/settings.service.ts
// In-memory cache of all settings. Loaded on startup.

import { prisma } from '../lib/prisma';
import crypto from 'crypto';

// Derive a 32-byte key from SESSION_SECRET for AES-256
const ENCRYPTION_KEY = crypto
  .createHash('sha256')
  .update(process.env.SESSION_SECRET ?? 'dev-secret')
  .digest(); // 32 bytes

const SENSITIVE_KEYS = new Set([
  'smtp.password',
  'apiKeys.value',
]);

function encrypt(text: string): string {
  const iv = crypto.randomBytes(16);
  const cipher = crypto.createCipheriv('aes-256-cbc', ENCRYPTION_KEY, iv);
  const encrypted = Buffer.concat([cipher.update(text, 'utf8'), cipher.final()]);
  return iv.toString('hex') + ':' + encrypted.toString('hex');
}

function decrypt(text: string): string {
  const [ivHex, encHex] = text.split(':');
  if (!ivHex || !encHex) return text; // not encrypted
  const iv = Buffer.from(ivHex, 'hex');
  const enc = Buffer.from(encHex, 'hex');
  const decipher = crypto.createDecipheriv('aes-256-cbc', ENCRYPTION_KEY, iv);
  return Buffer.concat([decipher.update(enc), decipher.final()]).toString('utf8');
}

// In-memory cache: key → raw (decrypted) value
const cache = new Map<string, string>();

export async function loadSettings(): Promise<void> {
  const rows = await prisma.setting.findMany();
  cache.clear();
  for (const row of rows) {
    const value = SENSITIVE_KEYS.has(row.key) ? decrypt(row.value) : row.value;
    cache.set(row.key, value);
  }
  console.log(`[settings] Loaded ${rows.length} settings into cache`);
}

export function getSetting(key: string): string | undefined {
  return cache.get(key);
}

export function getAllSettings(): Record<string, string> {
  return Object.fromEntries(cache);
}

export async function updateSetting(key: string, value: string): Promise<void> {
  const storedValue = SENSITIVE_KEYS.has(key) ? encrypt(value) : value;

  await prisma.setting.upsert({
    where: { key },
    update: { value: storedValue },
    create: {
      key,
      value: storedValue,
      group: key.split('.')[0] ?? 'general',
      label: key,
      type: 'text',
    },
  });

  // Update cache with raw value
  cache.set(key, value);
}

export async function getSettingsByGroup(): Promise<Record<string, Array<{
  key: string; value: string; label: string; type: string; options?: string;
}>>> {
  const rows = await prisma.setting.findMany({ orderBy: { id: 'asc' } });
  const grouped: Record<string, typeof rows> = {};

  for (const row of rows) {
    const group = row.group;
    if (!grouped[group]) grouped[group] = [];
    // Mask sensitive values
    grouped[group]!.push({
      ...row,
      value: SENSITIVE_KEYS.has(row.key) ? '••••••••' : row.value,
    });
  }

  return grouped;
}

// Seed default settings — call once on first startup
export async function seedDefaultSettings(): Promise<void> {
  const existing = await prisma.setting.count();
  if (existing > 0) return;

  const defaults = [
    // Branding
    { key: 'branding.appName',    value: 'MyApp',          group: 'branding',     label: 'App Name',          type: 'text' },
    { key: 'branding.logoUrl',    value: '',               group: 'branding',     label: 'Logo URL',          type: 'text' },
    { key: 'branding.accentColor',value: '#4f46e5',        group: 'branding',     label: 'Accent Colour',     type: 'text' },

    // SMTP
    { key: 'smtp.host',           value: '',               group: 'smtp',         label: 'SMTP Host',         type: 'text' },
    { key: 'smtp.port',           value: '587',            group: 'smtp',         label: 'SMTP Port',         type: 'number' },
    { key: 'smtp.user',           value: '',               group: 'smtp',         label: 'Username',          type: 'text' },
    { key: 'smtp.password',       value: '',               group: 'smtp',         label: 'Password',          type: 'password' },
    { key: 'smtp.from',           value: '',               group: 'smtp',         label: 'From Address',      type: 'text' },

    // Preferences
    { key: 'preferences.timezone',    value: 'UTC',        group: 'preferences',  label: 'Timezone',          type: 'text' },
    { key: 'preferences.pageSize',    value: '25',         group: 'preferences',  label: 'Default Page Size', type: 'number' },
    { key: 'preferences.dateFormat',  value: 'DD/MM/YYYY', group: 'preferences',  label: 'Date Format',       type: 'text' },
  ];

  await prisma.setting.createMany({ data: defaults });
  console.log('[settings] Default settings seeded');
}
