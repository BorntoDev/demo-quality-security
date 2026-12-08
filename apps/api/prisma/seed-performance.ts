/**
 * Bulk data for performance testing (Module 8).
 *
 *   npm run db:seed:perf                                  # 50 users, 10,000 requests
 *   npm run db:seed:perf -- --users 200 --requests 100000
 *
 * - Creates users perf-user-001@example.com … (password = SEED_DEMO_PASSWORD)
 * - Re-running replaces the previous performance data (demo accounts are untouched)
 * - Uses a fixed random seed, so every run produces the same dataset
 * WARNING: LOCAL DEVELOPMENT ONLY.
 */
import bcrypt from 'bcryptjs';
import { parseArgs } from 'node:util';
import type { RequestStatus } from '../src/generated/prisma/enums.js';
import { assertLocalEnvironment, createPrismaClient, daysAgo, requireEnv } from './seed-utils.js';

const PERF_EMAIL_PREFIX = 'perf-user-';
const BATCH_SIZE = 1000;

const TITLES = [
  'Laptop replacement',
  'Software license',
  'Travel reimbursement',
  'Conference ticket',
  'Access to production logs',
  'Annual leave',
  'Overtime approval',
  'New test device',
  'Cloud budget increase',
  'Training course',
];

/** Small deterministic PRNG (mulberry32) — same seed, same data. */
function createRandom(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function readOptions(): { users: number; requests: number } {
  const { values } = parseArgs({
    options: {
      users: { type: 'string', default: '50' },
      requests: { type: 'string', default: '10000' },
    },
  });
  const users = Number(values.users);
  const requests = Number(values.requests);
  if (!Number.isInteger(users) || users < 1 || !Number.isInteger(requests) || requests < 0) {
    throw new Error('--users must be >= 1 and --requests must be >= 0');
  }
  return { users, requests };
}

async function main(): Promise<void> {
  assertLocalEnvironment();
  const options = readOptions();
  const password = requireEnv('SEED_DEMO_PASSWORD');
  const prisma = createPrismaClient();
  const random = createRandom(20261202);
  const startedAt = Date.now();

  try {
    const admin = await prisma.user.findUnique({ where: { email: 'admin@example.com' } });
    if (!admin) {
      throw new Error(
        'Run "npm run db:seed" first (the admin account reviews generated requests).',
      );
    }

    // 1. Remove previous performance data
    const perfUsers = { email: { startsWith: PERF_EMAIL_PREFIX } };
    const removed = await prisma.request.deleteMany({ where: { createdBy: perfUsers } });
    await prisma.user.deleteMany({ where: perfUsers });
    console.log(`Removed ${removed.count} previous performance requests`);

    // 2. Users (one hash for all — hashing is intentionally slow)
    const passwordHash = await bcrypt.hash(password, 10);
    await prisma.user.createMany({
      data: Array.from({ length: options.users }, (_, index) => {
        const number = String(index + 1).padStart(3, '0');
        return {
          email: `${PERF_EMAIL_PREFIX}${number}@example.com`,
          name: `Perf User ${number}`,
          role: 'USER' as const,
          passwordHash,
        };
      }),
    });
    const userIds = (
      await prisma.user.findMany({ where: perfUsers, select: { id: true }, orderBy: { id: 'asc' } })
    ).map((user) => user.id);

    // 3. Requests in batches: ~60% pending, 25% approved, 15% rejected, spread over 180 days
    const now = new Date();
    for (let offset = 0; offset < options.requests; offset += BATCH_SIZE) {
      const size = Math.min(BATCH_SIZE, options.requests - offset);
      const batch = Array.from({ length: size }, (_, index) => {
        const roll = random();
        const status: RequestStatus =
          roll < 0.6 ? 'PENDING' : roll < 0.85 ? 'APPROVED' : 'REJECTED';
        const createdAt = daysAgo(random() * 180, now);
        const reviewed = status !== 'PENDING';
        const title = TITLES[Math.floor(random() * TITLES.length)] ?? 'Request';
        return {
          title: `${title} #${offset + index + 1}`,
          description: `Generated request ${offset + index + 1} for performance testing.`,
          status,
          createdById: userIds[Math.floor(random() * userIds.length)],
          createdAt,
          reviewedById: reviewed ? admin.id : null,
          reviewedAt: reviewed ? new Date(createdAt.getTime() + 3_600_000) : null,
          rejectionReason: status === 'REJECTED' ? 'Generated rejection reason.' : null,
        };
      });
      await prisma.request.createMany({ data: batch });
      process.stdout.write(`\r  Inserted ${offset + size}/${options.requests} requests`);
    }

    const seconds = ((Date.now() - startedAt) / 1000).toFixed(1);
    console.log(
      `\nPerformance data ready: ${options.users} users, ${options.requests} requests (${seconds}s)`,
    );
    console.log(`  Login as ${PERF_EMAIL_PREFIX}001@example.com with SEED_DEMO_PASSWORD`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error: unknown) => {
  console.error('\nPerformance seed failed:', error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
