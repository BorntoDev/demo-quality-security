#!/usr/bin/env node
// Module 1 — run the reference solution tests against the real app code, then clean up.
//
//   node training/module-01/scripts/verify-solutions.mjs          # API + Web
//   node training/module-01/scripts/verify-solutions.mjs api      # API only
//   node training/module-01/scripts/verify-solutions.mjs web      # Web only
//
// How it works: copies training/module-01/solutions/<app>/** into apps/<app>/ (same relative path),
// runs `npx vitest run <copied files>` with the app's own Vitest config, and ALWAYS deletes the copies
// afterwards. It refuses to overwrite a file that already exists in apps/ (e.g. a learner's own work).
// Needs `npm ci` in apps/api and apps/web first. Flutter (solutions/mobile) is not run by this script.
import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, readdirSync, rmSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const moduleDir = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const repoRoot = resolve(moduleDir, '..', '..');
const requested = process.argv.slice(2);
const apps = requested.length > 0 ? requested : ['api', 'web'];

function listFiles(dir) {
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    return statSync(full).isDirectory() ? listFiles(full) : [full];
  });
}

let failed = false;

for (const app of apps) {
  if (!['api', 'web'].includes(app)) {
    console.error(`Unknown app "${app}" (use api or web)`);
    process.exit(2);
  }
  const sourceDir = join(moduleDir, 'solutions', app);
  const appDir = join(repoRoot, 'apps', app);
  const copied = [];

  try {
    for (const file of listFiles(sourceDir)) {
      const rel = relative(sourceDir, file);
      const target = join(appDir, rel);
      if (existsSync(target)) {
        throw new Error(`Refusing to overwrite existing file: apps/${app}/${rel.split(sep).join('/')}`);
      }
      copyFileSync(file, target);
      copied.push(rel.split(sep).join('/'));
    }

    console.log(`\n=== apps/${app}: ${copied.join(', ')}`);
    const result = spawnSync('npx', ['vitest', 'run', ...copied], {
      cwd: appDir,
      stdio: 'inherit',
      shell: process.platform === 'win32',
    });
    if (result.status !== 0) {
      failed = true;
    }
  } finally {
    for (const rel of copied) {
      rmSync(join(appDir, rel), { force: true });
    }
  }
}

process.exit(failed ? 1 : 0);
