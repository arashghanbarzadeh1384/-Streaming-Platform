import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client.js';
import { resetAndSeedDemoData, seedDemoData } from '../src/database/demo-seed.js';

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error('DATABASE_URL is required to seed the database.');
}

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });

try {
  const reset = process.argv.includes('--reset');
  const result = reset ? await resetAndSeedDemoData(prisma) : await seedDemoData(prisma);
  console.log(`Seed completed ${reset ? '(database reset)' : ''}`);
  console.log(JSON.stringify(result, null, 2));
} finally {
  await prisma.$disconnect();
}
