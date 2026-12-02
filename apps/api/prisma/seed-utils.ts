// Shared helpers for the seed scripts (LOCAL DEVELOPMENT ONLY).
import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client.js';

export function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value || value.trim() === '') {
    throw new Error(`${name} is not set. Copy .env.example to .env and try again.`);
  }
  return value;
}

/** Seed data contains known passwords — refuse to run against production. */
export function assertLocalEnvironment(): void {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('Refusing to seed demo data when NODE_ENV=production.');
  }
}

export function createPrismaClient(): PrismaClient {
  const adapter = new PrismaPg({ connectionString: requireEnv('DATABASE_URL') });
  return new PrismaClient({ adapter });
}

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

export function hoursAgo(hours: number, from = new Date()): Date {
  return new Date(from.getTime() - hours * HOUR);
}

export function daysAgo(days: number, from = new Date()): Date {
  return new Date(from.getTime() - days * DAY);
}
