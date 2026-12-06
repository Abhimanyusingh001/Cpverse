import { PrismaClient, RankTier, UserRole } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { seedTopicContent } from './seedTopicContent';
import { SEED_PROBLEMS } from './seedProblems';
import { calculateLevelInfo, calculateRank } from '../src/utils/ranks';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding CPVERSE database...');

  // 1. Users & Profiles
  const adminHash = await bcrypt.hash('Admin@123', 10);
  const demoHash = await bcrypt.hash('Demo@123', 10);

  const usersSpec: Array<{
    email: string;
    username: string;
    role: UserRole;
    passwordHash: string;
    displayName: string;
    bio: string;
    xp: number;
    problemsSolved: number;
    contestsParticipated: number;
    contestPoints: number;
    editorialCount: number;
    currentStreak: number;
    maxStreak: number;
    isDemo: boolean;
    codeforcesHandle?: string;
    githubHandle?: string;
  }> = [
    {
      email: 'admin@cpverse.dev',
      username: 'cpverse_admin',
      role: 'ADMIN',
      passwordHash: adminHash,
      displayName: 'CPVERSE Commander',
      bio: 'Platform architect & contest problem setter.',
      xp: 14500,
      problemsSolved: 142,
      contestsParticipated: 18,
      contestPoints: 4200,
      editorialCount: 15,
      currentStreak: 14,
      maxStreak: 28,
      isDemo: false,
      codeforcesHandle: 'tourist',
      githubHandle: 'cpverse',
    },
    {
      email: 'nova@cpverse.dev',
      username: 'nova_pulse',
      role: 'USER',
      passwordHash: demoHash,
      displayName: 'Nova Pulse [Demo]',
      bio: 'Demo Grandmaster profile • Graph theory & DP speedrunner.',
      xp: 21450,
      problemsSolved: 218,
      contestsParticipated: 24,
      contestPoints: 6850,
      editorialCount: 19,
      currentStreak: 21,
      maxStreak: 42,
      isDemo: true,
      codeforcesHandle: 'nova_demo',
      githubHandle: 'nova-cp',
    },
    {
      email: 'cipher@cpverse.dev',
      username: 'cipher_k',
      role: 'USER',
      passwordHash: demoHash,
      displayName: 'Cipher K [Demo]',
      bio: 'Demo Master profile • Writing clear C++ & Python editorials.',
      xp: 12800,
      problemsSolved: 134,
      contestsParticipated: 15,
      contestPoints: 3900,
      editorialCount: 22,
      currentStreak: 9,
      maxStreak: 19,
      isDemo: true,
      codeforcesHandle: 'cipher_demo',
    },
    {
      email: 'orion@cpverse.dev',
      username: 'orion_bit',
      role: 'USER',
      passwordHash: demoHash,
      displayName: 'Orion Bit [Demo]',
      bio: 'Demo Diamond profile • Grinding binary search & bitmasks.',
      xp: 7850,
      problemsSolved: 89,
      contestsParticipated: 11,
      contestPoints: 2450,
      editorialCount: 7,
      currentStreak: 6,
      maxStreak: 14,
      isDemo: true,
    },
    {
      email: 'lyra@cpverse.dev',
      username: 'lyra_dev',
      role: 'USER',
      passwordHash: demoHash,
      displayName: 'Lyra Dev [Demo]',
      bio: 'Demo Platinum profile • Exploring the DSA Universe.',
      xp: 4120,
      problemsSolved: 52,
      contestsParticipated: 6,
      contestPoints: 1350,
      editorialCount: 4,
      currentStreak: 4,
      maxStreak: 11,
      isDemo: true,
    },
  ];

  const userMap: Record<string, string> = {};

  for (const spec of usersSpec) {
    const levelInfo = calculateLevelInfo(spec.xp);
    const rank: RankTier = calculateRank(spec.xp);
    const user = await prisma.user.upsert({
      where: { email: spec.email },
      create: {
        email: spec.email,
        username: spec.username,
        passwordHash: spec.passwordHash,
        role: spec.role,
        profile: {
          create: {
            displayName: spec.displayName,
            bio: spec.bio,
            xp: spec.xp,
            weeklyXp: Math.round(spec.xp * 0.12),
            monthlyXp: Math.round(spec.xp * 0.35),
            level: levelInfo.level,
            rank,
            problemsSolved: spec.problemsSolved,
            contestsParticipated: spec.contestsParticipated,
            contestPoints: spec.contestPoints,
            editorialCount: spec.editorialCount,
            currentStreak: spec.currentStreak,
            maxStreak: spec.maxStreak,
            lastActiveDate: new Date(),
            isDemo: spec.isDemo,
            codeforcesHandle: spec.codeforcesHandle,
            githubHandle: spec.githubHandle,
          },
        },
      },
      update: {
        role: spec.role,
      },
    });
    userMap[spec.username] = user.id;
  }

  // 2. Topics & Lessons
  const topicMap = await seedTopicContent(prisma);

  // 3. Problems & Test Cases
  const problemMap: Record<string, string> = {};
  for (const p of SEED_PROBLEMS) {
    const problem = await prisma.problem.upsert({
      where: { slug: p.slug },
      create: {
        slug: p.slug,
        title: p.title,
        platform: p.platform,
        isOwned: p.isOwned,
        externalId: p.externalId,
        externalUrl: p.externalUrl,
        sourceAttribution: p.sourceAttribution,
        difficulty: p.difficulty,
        rating: p.rating,
        tags: p.tags,
        topicSlug: p.topicSlug,
        statement: p.statement,
        inputFormat: p.inputFormat,
        outputFormat: p.outputFormat,
        constraints: p.constraints,
        timeLimitMs: p.timeLimitMs,
        memoryLimitMb: p.memoryLimitMb,
        xpReward: p.xpReward,
        starterCpp: p.starterCpp,
        starterJava: p.starterJava,
        starterPython: p.starterPython,
        authorId: userMap['cpverse_admin'],
      },
      update: {
        title: p.title,
        statement: p.statement,
        starterCpp: p.starterCpp,
        starterJava: p.starterJava,
        starterPython: p.starterPython,
      },
    });
    problemMap[p.slug] = problem.id;

    const existingCases = await prisma.problemTestCase.count({ where: { problemId: problem.id } });
    if (existingCases === 0 && p.testCases.length > 0) {
      await prisma.problemTestCase.createMany({
        data: p.testCases.map((tc, idx) => ({
          problemId: problem.id,
          input: tc.input,
          expectedOutput: tc.expectedOutput,
          explanation: tc.explanation ?? null,
          isHidden: tc.isHidden,
          orderIndex: idx,
        })),
      });
    }
  }

  // 4. Quests
  const questsData = [
    {
      code: 'daily_solve_two',
      title: 'Dual Core Solver',
      description: 'Solve 2 problems today (verified Judge0 or tracked practice).',
      frequency: 'DAILY' as const,
      category: 'SOLVE_PROBLEMS' as const,
      targetCount: 2,
      xpReward: 75,
    },
    {
      code: 'daily_arena_run',
      title: 'Arena Challenger',
      description: 'Complete 1 interactive challenge in the Algorithm Arena.',
      frequency: 'DAILY' as const,
      category: 'ARENA_GAME' as const,
      targetCount: 1,
      xpReward: 60,
    },
    {
      code: 'daily_topic_study',
      title: 'Star Map Explorer',
      description: 'Complete 1 DSA Universe topic node today.',
      frequency: 'DAILY' as const,
      category: 'COMPLETE_TOPIC' as const,
      targetCount: 1,
      xpReward: 80,
    },
    {
      code: 'weekly_editorial',
      title: 'Knowledge Architect',
      description: 'Publish 1 community editorial in the Solution Hub this week.',
      frequency: 'WEEKLY' as const,
      category: 'PUBLISH_EDITORIAL' as const,
      targetCount: 1,
      xpReward: 150,
    },
    {
      code: 'weekly_contest',
      title: 'Cosmic Competitor',
      description: 'Join and compete in 1 virtual contest this week.',
      frequency: 'WEEKLY' as const,
      category: 'JOIN_CONTEST' as const,
      targetCount: 1,
      xpReward: 180,
    },
  ];

  for (const q of questsData) {
    await prisma.quest.upsert({
      where: { code: q.code },
      create: q,
      update: { title: q.title, description: q.description, xpReward: q.xpReward, targetCount: q.targetCount },
    });
  }

  // 5. Achievements
  const achievementsData = [
    {
      code: 'first_blood',
      title: 'First Light',
      description: 'Solve your very first problem in CPVERSE.',
      icon: 'Sparkles',
      tier: 'BRONZE',
      xpBonus: 50,
      criteria: { type: 'PROBLEMS_SOLVED', threshold: 1 },
    },
    {
      code: 'ten_solves',
      title: 'Deca Solver',
      description: 'Reach 10 problems solved.',
      icon: 'Flame',
      tier: 'SILVER',
      xpBonus: 120,
      criteria: { type: 'PROBLEMS_SOLVED', threshold: 10 },
    },
    {
      code: 'streak_7',
      title: 'Seven-Day Orbit',
      description: 'Maintain a 7-day learning & coding streak.',
      icon: 'CalendarCheck',
      tier: 'GOLD',
      xpBonus: 150,
      criteria: { type: 'STREAK', threshold: 7 },
    },
    {
      code: 'dsa_navigator',
      title: 'Universe Navigator',
      description: 'Complete 5 topics in the DSA Universe.',
      icon: 'Compass',
      tier: 'GOLD',
      xpBonus: 180,
      criteria: { type: 'TOPICS_COMPLETED', threshold: 5 },
    },
    {
      code: 'editorial_sage',
      title: 'Editorial Sage',
      description: 'Publish 3 editorials in the Solution Hub.',
      icon: 'BookOpen',
      tier: 'PLATINUM',
      xpBonus: 220,
      criteria: { type: 'EDITORIALS_PUBLISHED', threshold: 3 },
    },
    {
      code: 'contest_veteran',
      title: 'Contest Veteran',
      description: 'Participate in 3 virtual contests.',
      icon: 'Trophy',
      tier: 'PLATINUM',
      xpBonus: 250,
      criteria: { type: 'CONTESTS_JOINED', threshold: 3 },
    },
    {
      code: 'xp_5000',
      title: 'Nebula Ascendant',
      description: 'Accumulate 5,000 total XP.',
      icon: 'Rocket',
      tier: 'DIAMOND',
      xpBonus: 300,
      criteria: { type: 'XP_TOTAL', threshold: 5000 },
    },
  ];

  for (const a of achievementsData) {
    await prisma.achievement.upsert({
      where: { code: a.code },
      create: a,
      update: { title: a.title, description: a.description, xpBonus: a.xpBonus },
    });
  }

  // 6. Demo Contests
  const now = new Date();
  const oneHourAgo = new Date(now.getTime() - 60 * 60 * 1000);
  const twoDaysLater = new Date(now.getTime() + 48 * 60 * 60 * 1000);
  const fiveDaysAgo = new Date(now.getTime() - 5 * 24 * 60 * 60 * 1000);

  const liveContest = await prisma.contest.upsert({
    where: { slug: 'cpverse-nebula-round-1' },
    create: {
      slug: 'cpverse-nebula-round-1',
      title: 'CPVERSE Nebula Round #1 (Demo Live)',
      description: 'A balanced 4-problem virtual round mixing CPVERSE Judge0-verified tasks and an external Codeforces warm-up.',
      type: 'OFFICIAL',
      status: 'LIVE',
      startTime: oneHourAgo,
      durationMinutes: 120,
      scoringRule: 'ICPC_POINTS',
      xpRewardPool: 400,
      isPublished: true,
      isDemo: true,
      creatorId: userMap['cpverse_admin'],
    },
    update: {},
  });

  const upcomingContest = await prisma.contest.upsert({
    where: { slug: 'cpverse-cosmic-sprint-2' },
    create: {
      slug: 'cpverse-cosmic-sprint-2',
      title: 'Cosmic Sprint #2: Binary Search & DP',
      description: 'Upcoming timed contest focused on parametric binary search, knapsack states, and shortest paths.',
      type: 'OFFICIAL',
      status: 'UPCOMING',
      startTime: twoDaysLater,
      durationMinutes: 90,
      scoringRule: 'ICPC_POINTS',
      xpRewardPool: 500,
      isPublished: true,
      isDemo: true,
      creatorId: userMap['cpverse_admin'],
    },
    update: {},
  });

  const pastContest = await prisma.contest.upsert({
    where: { slug: 'cpverse-genesis-cup' },
    create: {
      slug: 'cpverse-genesis-cup',
      title: 'Genesis Cup (Virtual Replay Ready)',
      description: 'Past championship round open anytime in personal Virtual Contest mode.',
      type: 'OFFICIAL',
      status: 'ENDED',
      startTime: fiveDaysAgo,
      durationMinutes: 90,
      scoringRule: 'ICPC_POINTS',
      xpRewardPool: 350,
      isPublished: true,
      isDemo: true,
      creatorId: userMap['cpverse_admin'],
    },
    update: {},
  });

  // Link contest problems if empty
  const liveProblemsCount = await prisma.contestProblem.count({ where: { contestId: liveContest.id } });
  if (liveProblemsCount === 0) {
    await prisma.contestProblem.createMany({
      data: [
        { contestId: liveContest.id, problemId: problemMap['cosmic-two-sum-indices'], label: 'A', points: 100, orderIndex: 0 },
        { contestId: liveContest.id, problemId: problemMap['nebula-max-subarray'], label: 'B', points: 200, orderIndex: 1 },
        { contestId: liveContest.id, problemId: problemMap['warp-gate-binary-search'], label: 'C', points: 300, orderIndex: 2 },
        { contestId: liveContest.id, problemId: problemMap['cf-4a-watermelon'], label: 'D', points: 100, orderIndex: 3 },
      ],
    });
  }

  const upcomingCount = await prisma.contestProblem.count({ where: { contestId: upcomingContest.id } });
  if (upcomingCount === 0) {
    await prisma.contestProblem.createMany({
      data: [
        { contestId: upcomingContest.id, problemId: problemMap['quantum-bracket-validator'], label: 'A', points: 100, orderIndex: 0 },
        { contestId: upcomingContest.id, problemId: problemMap['chrono-knapsack-vault'], label: 'B', points: 250, orderIndex: 1 },
        { contestId: upcomingContest.id, problemId: problemMap['hyperdrive-shortest-route'], label: 'C', points: 400, orderIndex: 2 },
      ],
    });
  }

  const pastCount = await prisma.contestProblem.count({ where: { contestId: pastContest.id } });
  if (pastCount === 0) {
    await prisma.contestProblem.createMany({
      data: [
        { contestId: pastContest.id, problemId: problemMap['prime-beacon-count'], label: 'A', points: 100, orderIndex: 0 },
        { contestId: pastContest.id, problemId: problemMap['orbital-distinct-window'], label: 'B', points: 200, orderIndex: 1 },
        { contestId: pastContest.id, problemId: problemMap['hyperdrive-shortest-route'], label: 'C', points: 350, orderIndex: 2 },
      ],
    });

    await prisma.contestParticipant.createMany({
      data: [
        {
          contestId: pastContest.id,
          userId: userMap['nova_pulse'],
          verifiedScore: 650,
          penaltyMinutes: 48,
          solvedProblemIds: [
            problemMap['prime-beacon-count'],
            problemMap['orbital-distinct-window'],
            problemMap['hyperdrive-shortest-route'],
          ],
          xpRewardClaimed: true,
        },
        {
          contestId: pastContest.id,
          userId: userMap['cipher_k'],
          verifiedScore: 300,
          penaltyMinutes: 31,
          solvedProblemIds: [problemMap['prime-beacon-count'], problemMap['orbital-distinct-window']],
          xpRewardClaimed: true,
        },
      ],
      skipDuplicates: true,
    });
  }

  // 7. Demo Solution Editorials
  const existingSolutions = await prisma.solutionPost.count();
  if (existingSolutions === 0) {
    const sol1 = await prisma.solutionPost.create({
      data: {
        authorId: userMap['cipher_k'],
        problemId: problemMap['warp-gate-binary-search'],
        title: '[Demo Editorial] Why Binary Search on Answer Crushes Partition Problems',
        problemTitle: 'Warp Gate Threshold',
        problemUrl: '/problems/warp-gate-binary-search',
        platform: 'CPVERSE',
        difficulty: 'MEDIUM',
        tags: ['binary-search', 'greedy'],
        language: 'CPP',
        approach:
          'Notice monotonicity: if ship capacity C lets us deliver all pods in <= D days, any capacity > C also works. So the feasibility predicate is false, false, ..., true, true. Set lo = max(weights) and hi = sum(weights), then greedily pack pods per day in O(N) inside each binary search step.',
        codeSnippet: `bool canShip(const vector<int>& w, int d, int cap) {
    int days = 1, cur = 0;
    for (int x : w) {
        if (cur + x > cap) { days++; cur = 0; }
        cur += x;
    }
    return days <= d;
}`,
        timeComplexity: 'O(N log(sum(W)))',
        spaceComplexity: 'O(1)',
        upvotesCount: 24,
        commentsCount: 1,
        viewsCount: 185,
        isDemo: true,
      },
    });

    await prisma.comment.create({
      data: {
        authorId: userMap['nova_pulse'],
        solutionPostId: sol1.id,
        content: 'Setting lo = max(w) is the subtle edge case people often forget—great breakdown!',
      },
    });

    await prisma.solutionPost.create({
      data: {
        authorId: userMap['nova_pulse'],
        problemId: problemMap['hyperdrive-shortest-route'],
        title: '[Demo Editorial] Avoiding TLE in Sparse Dijkstra with Lazy Deletion',
        problemTitle: 'Hyperdrive Shortest Route',
        problemUrl: '/problems/hyperdrive-shortest-route',
        platform: 'CPVERSE',
        difficulty: 'HARD',
        tags: ['graphs', 'dijkstra', 'heaps'],
        language: 'PYTHON',
        approach:
          'Instead of decrease-key on a binary heap, push (new_dist, node) whenever relaxing an edge and skip popped entries where d > dist[u]. That single guard keeps complexity strictly O((V + E) log V).',
        codeSnippet: `while pq:
    d, u = heapq.heappop(pq)
    if d > dist[u]:
        continue
    for v, w in adj[u]:
        if d + w < dist[v]:
            dist[v] = d + w
            heapq.heappush(pq, (dist[v], v))`,
        timeComplexity: 'O((V + E) log V)',
        spaceComplexity: 'O(V + E)',
        upvotesCount: 31,
        commentsCount: 0,
        viewsCount: 240,
        isDemo: true,
      },
    });
  }

  // 8. Demo Study Groups & Community Posts
  const existingGroups = await prisma.studyGroup.count();
  if (existingGroups === 0) {
    const g1 = await prisma.studyGroup.create({
      data: {
        name: 'Graph & DP Night Owls [Demo]',
        slug: 'graph-dp-night-owls',
        description: 'Weekly peer group tackling CSES Graph Algorithms and AtCoder DP tasks together.',
        focusTopic: 'Dynamic Programming & Graphs',
        ownerId: userMap['nova_pulse'],
      },
    });
    await prisma.studyGroupMember.create({
      data: { studyGroupId: g1.id, userId: userMap['nova_pulse'] },
    });

    await prisma.communityPost.createMany({
      data: [
        {
          authorId: userMap['cpverse_admin'],
          contestId: liveContest.id,
          category: 'ANNOUNCEMENT',
          title: 'Welcome to CPVERSE Nebula Round #1 — Format & Rules',
          content:
            'Problems A, B, and C are CPVERSE-owned problems judged securely via Judge0 against hidden test cases. Problem D is a warm-up external link to Codeforces 4A where self-reported solves are tracked separately from verified points.',
          tags: ['announcement', 'contest'],
          isPinned: true,
        },
        {
          authorId: userMap['cipher_k'],
          contestId: pastContest.id,
          category: 'POST_CONTEST',
          title: '[Demo Thread] Genesis Cup Problem C — When Dijkstra Beats BFS',
          content:
            'Share your approaches for Genesis Cup Problem C! Did anyone try 0-1 BFS vs standard min-heap Dijkstra?',
          tags: ['post-contest', 'graphs'],
          isPinned: false,
        },
      ],
    });
  }

  // 9. Demo DailyActivity heatmap entries for nova_pulse & admin
  const existingActivity = await prisma.dailyActivity.count();
  if (existingActivity === 0) {
    const entries = [];
    for (let i = 0; i < 45; i++) {
      if (i % 3 === 0 || i % 5 === 0) {
        const d = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
        const dateKey = d.toISOString().slice(0, 10);
        entries.push({
          userId: userMap['nova_pulse'],
          dateKey,
          problemsCount: (i % 4) + 1,
          xpEarned: ((i % 4) + 1) * 75,
          actionsCount: (i % 4) + 2,
        });
      }
    }
    await prisma.dailyActivity.createMany({ data: entries, skipDuplicates: true });
  }

  // Mark Arrays topic completed for admin & nova_pulse as starter progress
  await prisma.userProgress.upsert({
    where: {
      userId_topicId: {
        userId: userMap['nova_pulse'],
        topicId: topicMap['arrays'],
      },
    },
    create: {
      userId: userMap['nova_pulse'],
      topicId: topicMap['arrays'],
      completed: true,
      progressPct: 100,
      completedAt: new Date(),
    },
    update: {},
  });

  console.log('CPVERSE database seeded successfully!');
}

main()
  .catch((e) => {
    console.error('Seed error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
