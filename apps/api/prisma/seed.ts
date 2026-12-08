/**
 * Demo data for local development and the classroom.
 *
 *   npm run db:seed     — safe to run many times (idempotent)
 *   npm run db:reset    — drop everything, re-apply migrations, then seed
 *
 * Demo accounts share the password from SEED_DEMO_PASSWORD (.env).
 * WARNING: LOCAL DEVELOPMENT ONLY — never run this against a real environment.
 */
import bcrypt from 'bcryptjs';
import type { RequestStatus, Role } from '../src/generated/prisma/enums.js';
import {
  assertLocalEnvironment,
  createPrismaClient,
  daysAgo,
  hoursAgo,
  requireEnv,
} from './seed-utils.js';

interface DemoUser {
  email: string;
  name: string;
  role: Role;
}

interface SampleRequest {
  owner: string;
  title: string;
  description: string;
  status: RequestStatus;
  createdAt: Date;
  reviewedAt?: Date;
  rejectionReason?: string;
}

const DEMO_USERS: DemoUser[] = [
  { email: 'admin@example.com', name: 'Alex Morgan', role: 'ADMIN' },
  { email: 'user@example.com', name: 'Uma Patel', role: 'USER' },
  { email: 'user2@example.com', name: 'Ben Carter', role: 'USER' },
];

const ADMIN_EMAIL = 'admin@example.com';

function sampleRequests(now: Date): SampleRequest[] {
  return [
    {
      owner: 'user@example.com',
      title: 'New laptop for development',
      description:
        'My current laptop is six years old and runs out of memory when the Docker stack and the mobile emulator run at the same time. Requesting a 32 GB model.',
      status: 'PENDING',
      createdAt: daysAgo(1, now),
    },
    {
      owner: 'user@example.com',
      title: 'Second monitor for home office',
      description:
        'A 27-inch monitor would make code reviews and pair programming sessions much easier.',
      status: 'PENDING',
      createdAt: hoursAgo(3, now),
    },
    {
      owner: 'user@example.com',
      title: 'Upgrade IDE license to the Ultimate edition',
      description:
        'The Ultimate edition includes the database tools and profiler we use in the performance workshop.',
      status: 'PENDING',
      createdAt: daysAgo(2, now),
    },
    {
      owner: 'user@example.com',
      title: 'Read-only access to the staging database',
      description: 'Needed to investigate the slow dashboard query reported by the QA team.',
      status: 'APPROVED',
      createdAt: daysAgo(5, now),
      reviewedAt: daysAgo(4, now),
    },
    {
      owner: 'user@example.com',
      title: 'Annual leave: 23-27 December',
      description:
        'Five days of annual leave over the holidays. Handover notes are in the team wiki.',
      status: 'APPROVED',
      createdAt: daysAgo(12, now),
      reviewedAt: daysAgo(11, now),
    },
    {
      owner: 'user@example.com',
      title: 'Conference ticket: DevSecOps Summit',
      description: 'Two-day conference covering supply-chain security and CI/CD hardening.',
      status: 'REJECTED',
      createdAt: daysAgo(10, now),
      reviewedAt: daysAgo(9, now),
      rejectionReason:
        'The training budget for this quarter is already allocated. Please resubmit next quarter.',
    },
    {
      owner: 'user2@example.com',
      title: 'VPN access for remote work',
      description: 'I will be working remotely two days a week starting next month.',
      status: 'PENDING',
      createdAt: hoursAgo(6, now),
    },
    {
      owner: 'user2@example.com',
      title: 'Team lunch budget for the sprint demo',
      description: 'Lunch for eight people after the sprint 14 demo with the customer.',
      status: 'PENDING',
      createdAt: daysAgo(1, now),
    },
    {
      owner: 'user2@example.com',
      title: 'Cloud sandbox account',
      description:
        'A personal sandbox account to try infrastructure changes before opening a merge request.',
      status: 'APPROVED',
      createdAt: daysAgo(15, now),
      reviewedAt: daysAgo(14, now),
    },
    {
      owner: 'user2@example.com',
      title: 'Ergonomic office chair',
      description: 'My current chair is broken and causes back pain after long sessions.',
      status: 'REJECTED',
      createdAt: daysAgo(8, now),
      reviewedAt: daysAgo(7, now),
      rejectionReason: 'Please submit this through the facilities request form instead.',
    },
  ];
}

async function main(): Promise<void> {
  assertLocalEnvironment();
  const demoPassword = requireEnv('SEED_DEMO_PASSWORD');
  const prisma = createPrismaClient();

  try {
    const passwordHash = await bcrypt.hash(demoPassword, 10);
    const userIds = new Map<string, number>();

    for (const user of DEMO_USERS) {
      // upsert: re-running the seed resets name, role and password to the demo values
      const saved = await prisma.user.upsert({
        where: { email: user.email },
        update: { name: user.name, role: user.role, passwordHash },
        create: { ...user, passwordHash },
      });
      userIds.set(user.email, saved.id);
    }

    const adminId = userIds.get(ADMIN_EMAIL)!;
    let created = 0;

    for (const sample of sampleRequests(new Date())) {
      const createdById = userIds.get(sample.owner)!;
      // Idempotent: a sample request is only inserted once per owner + title
      const existing = await prisma.request.findFirst({
        where: { createdById, title: sample.title },
        select: { id: true },
      });
      if (existing) {
        continue;
      }

      const isReviewed = sample.status !== 'PENDING';
      await prisma.request.create({
        data: {
          title: sample.title,
          description: sample.description,
          status: sample.status,
          createdById,
          createdAt: sample.createdAt,
          reviewedById: isReviewed ? adminId : null,
          reviewedAt: isReviewed ? (sample.reviewedAt ?? null) : null,
          rejectionReason: sample.rejectionReason ?? null,
        },
      });
      created += 1;
    }

    const totalRequests = await prisma.request.count();
    console.log('Seed completed (local development only)');
    console.table(
      DEMO_USERS.map((user) => ({
        email: user.email,
        role: user.role,
        password: '<SEED_DEMO_PASSWORD>',
      })),
    );
    console.log(`  Sample requests created: ${created}  |  Requests in database: ${totalRequests}`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error: unknown) => {
  console.error('Seed failed:', error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
