// prisma/seed.ts
// Run with: npx prisma db seed
// Creates the initial admin user if no users exist.

import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  const existing = await prisma.user.count();
  if (existing > 0) {
    console.log('Users already exist — skipping seed.');
    return;
  }

  const password = await bcrypt.hash('admin', 12);
  await prisma.user.create({
    data: { username: 'admin', password, role: 'admin' },
  });

  console.log('✓ Created admin user (username: admin, password: admin)');
  console.log('  ⚠️  Change the password immediately after first login.');
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
