import type { PrismaClient } from '@prisma/client';
import { SEED_TOPICS } from './seedTopics';
import {
  CPALGO_LESSON_EXPANSIONS,
  CPALGO_TOPIC_ADDITIONS,
  cpAlgorithmsAttribution,
} from './expandedTopicContent';

export async function seedTopicContent(prisma: PrismaClient) {
  const topicMap: Record<string, string> = {};
  const topicSeeds = [...SEED_TOPICS, ...CPALGO_TOPIC_ADDITIONS].map((topic) => {
    const expansion = CPALGO_LESSON_EXPANSIONS[topic.slug];
    const lesson = { ...topic.lesson, ...expansion };
    const existingSourceUrls = new Set(lesson.sourceLinks.map((source) => source.url));
    lesson.sourceLinks = [
      ...lesson.sourceLinks,
      ...cpAlgorithmsAttribution(topic.slug).filter((source) => !existingSourceUrls.has(source.url)),
    ];
    return { ...topic, lesson };
  });

  for (const topicSeed of topicSeeds) {
    const topic = await prisma.topic.upsert({
      where: { slug: topicSeed.slug },
      create: {
        slug: topicSeed.slug,
        title: topicSeed.title,
        category: topicSeed.category,
        summary: topicSeed.summary,
        difficulty: topicSeed.difficulty,
        orderIndex: topicSeed.orderIndex,
        xpReward: topicSeed.xpReward,
        posX: topicSeed.posX,
        posY: topicSeed.posY,
        prerequisiteSlugs: topicSeed.prerequisiteSlugs,
        icon: topicSeed.icon,
        estimatedMinutes: topicSeed.estimatedMinutes,
      },
      update: {
        title: topicSeed.title,
        category: topicSeed.category,
        summary: topicSeed.summary,
        difficulty: topicSeed.difficulty,
        orderIndex: topicSeed.orderIndex,
        xpReward: topicSeed.xpReward,
        posX: topicSeed.posX,
        posY: topicSeed.posY,
        prerequisiteSlugs: topicSeed.prerequisiteSlugs,
        icon: topicSeed.icon,
        estimatedMinutes: topicSeed.estimatedMinutes,
      },
    });
    topicMap[topicSeed.slug] = topic.id;

    await prisma.lesson.upsert({
      where: { slug: `${topicSeed.slug}-core-lesson` },
      create: {
        topicId: topic.id,
        slug: `${topicSeed.slug}-core-lesson`,
        title: topicSeed.lesson.title,
        orderIndex: 1,
        easyExplanation: topicSeed.lesson.easyExplanation,
        detailedConcept: topicSeed.lesson.detailedConcept,
        patterns: topicSeed.lesson.patterns,
        cppCode: topicSeed.lesson.cppCode,
        javaCode: topicSeed.lesson.javaCode,
        pythonCode: topicSeed.lesson.pythonCode,
        timeComplexity: topicSeed.lesson.timeComplexity,
        spaceComplexity: topicSeed.lesson.spaceComplexity,
        sourceLinks: topicSeed.lesson.sourceLinks,
      },
      update: {
        title: topicSeed.lesson.title,
        easyExplanation: topicSeed.lesson.easyExplanation,
        detailedConcept: topicSeed.lesson.detailedConcept,
        patterns: topicSeed.lesson.patterns,
        cppCode: topicSeed.lesson.cppCode,
        javaCode: topicSeed.lesson.javaCode,
        pythonCode: topicSeed.lesson.pythonCode,
        timeComplexity: topicSeed.lesson.timeComplexity,
        spaceComplexity: topicSeed.lesson.spaceComplexity,
        sourceLinks: topicSeed.lesson.sourceLinks,
      },
    });
  }

  return topicMap;
}
