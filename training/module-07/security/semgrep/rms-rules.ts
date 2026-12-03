// Test cases for rms-rules.yml — run: semgrep --test training/module-07/security/semgrep/
// TRAINING FIXTURE ONLY: intentionally insecure snippets, never imported by the application.
/* eslint-disable */
declare const prisma: any;
declare const JwtModule: any;
declare const jwtService: any;
declare const logger: any;
declare const search: string;
declare const dto: { email: string; password: string };

export async function rawSqlExamples() {
  // ruleid: rms-prisma-raw-query-with-interpolation
  await prisma.$queryRawUnsafe(`SELECT * FROM requests WHERE title ILIKE '%${search}%'`);
  // ruleid: rms-prisma-raw-query-with-interpolation
  await prisma.$executeRawUnsafe("DELETE FROM requests WHERE title = '" + search + "'");
  // ok: rms-prisma-raw-query-with-interpolation
  await prisma.$queryRaw`SELECT * FROM requests WHERE title ILIKE ${'%' + search + '%'}`;
  // ok: rms-prisma-raw-query-with-interpolation
  await prisma.$queryRawUnsafe('SELECT * FROM requests WHERE id = $1', 1);
}

// ruleid: rms-jwt-secret-hardcoded
export const insecureJwt = JwtModule.register({
  secret: 'super-secret-key',
  signOptions: { expiresIn: 3600 },
});

export const signed =
  // ruleid: rms-jwt-secret-hardcoded
  jwtService.sign({ sub: 1 }, 'super-secret-key');

// ruleid: rms-jwt-verify-without-algorithms
export const noAlgorithms = { secret: process.env.JWT_SECRET, verifyOptions: { issuer: 'rms-api' } };
// ok: rms-jwt-verify-without-algorithms
export const pinned = { verifyOptions: { algorithms: ['HS256'], issuer: 'rms-api' } };

export function loginLog() {
  // ruleid: rms-logs-password
  logger.warn(`Failed login for ${dto.email} with ${dto.password}`);
  // ok: rms-logs-password
  logger.warn(`Failed login attempt for "${dto.email}"`);
}
