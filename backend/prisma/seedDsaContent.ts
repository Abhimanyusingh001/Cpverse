import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import { seedTopicContent } from './seedTopicContent';

const prisma = new PrismaClient();

seedTopicContent(prisma)
  .then((topicMap) => {
    console.log(`Seeded ${Object.keys(topicMap).length} DSA topics and lessons.`);
  })
  .catch((error: unknown) => {
    console.error('Failed to seed DSA topic content:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
