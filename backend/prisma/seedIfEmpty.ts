import { execFileSync } from 'child_process';
import path from 'path';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function ensureSeeded() {
  const topicCount = await prisma.topic.count();
  const problemCount = await prisma.problem.count();

  if (topicCount > 0 && problemCount > 0) {
    console.log(
      `Database already seeded (${topicCount} topics, ${problemCount} problems). Skipping seed.`
    );
    return;
  }

  console.log('Empty database detected. Running initial CPVERSE seed...');
  const tsxBin = require.resolve('tsx/cli');
  const seedScript = path.resolve(__dirname, 'seed.ts');
  execFileSync(process.execPath, [tsxBin, seedScript], { stdio: 'inherit' });
}

ensureSeeded()
  .catch((err) => {
    console.error('Seed check failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
