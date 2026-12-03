#!/usr/bin/env node
// Turns the raw output of run.sh into the numbers used in the Module 8 report. No dependencies.
//
//   node performance/bench/summarize.mjs digest <resultDir> <rawDir>
//       → k6-summary.json (without setup_data/JWTs), digest.json, digest.md, latency-histogram.csv
//   node performance/bench/summarize.mjs compare <out.md> <resultDir> <resultDir> [...]
//       → Before / After table (first directory = baseline)
//
// Latency, throughput and error rate are computed from the raw k6 samples in the STEADY-STATE
// window only (the seconds where the VU count is at its maximum), so ramp-up / ramp-down and the
// setup() logins do not dilute the numbers. Stress runs (load_level tag) are reported per level.
import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline';
import zlib from 'node:zlib';

// ---------------------------------------------------------------------------------------- helpers
function parseCsvLine(line) {
  const fields = [];
  let current = '';
  let quoted = false;
  for (let i = 0; i < line.length; i += 1) {
    const char = line[i];
    if (quoted) {
      if (char === '"' && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else if (char === '"') {
        quoted = false;
      } else {
        current += char;
      }
    } else if (char === '"') {
      quoted = true;
    } else if (char === ',') {
      fields.push(current);
      current = '';
    } else {
      current += char;
    }
  }
  fields.push(current);
  return fields;
}

/** Linear interpolation between closest ranks (same idea as k6's trend percentiles). */
function percentile(sorted, p) {
  if (sorted.length === 0) return null;
  const rank = (p / 100) * (sorted.length - 1);
  const low = Math.floor(rank);
  const high = Math.ceil(rank);
  return sorted[low] + (sorted[high] - sorted[low]) * (rank - low);
}

function stats(values) {
  const sorted = [...values].sort((a, b) => a - b);
  const sum = sorted.reduce((total, value) => total + value, 0);
  return {
    count: sorted.length,
    avg: sorted.length ? sum / sorted.length : null,
    p50: percentile(sorted, 50),
    p90: percentile(sorted, 90),
    p95: percentile(sorted, 95),
    p99: percentile(sorted, 99),
    max: sorted.length ? sorted[sorted.length - 1] : null,
  };
}

// Loops instead of Math.min(...array): large runs have more samples than the engine allows as arguments
function minOf(values) {
  let result = Infinity;
  for (const value of values) if (value < result) result = value;
  return result === Infinity ? null : result;
}
function maxOf(values) {
  let result = -Infinity;
  for (const value of values) if (value > result) result = value;
  return result === -Infinity ? null : result;
}

const mean = (values) => (values.length ? values.reduce((a, b) => a + b, 0) / values.length : null);
const round = (value, digits = 1) => (value === null || value === undefined ? null : Number(value.toFixed(digits)));

function toMiB(text) {
  const match = /([\d.]+)\s*([KMGT]?i?B)/i.exec(text || '');
  if (!match) return null;
  const factor = { B: 1 / 1048576, KIB: 1 / 1024, KB: 1 / 1024, MIB: 1, MB: 1, GIB: 1024, GB: 1024 }[match[2].toUpperCase()];
  return Number(match[1]) * (factor ?? 1);
}

function readCsv(file) {
  if (!fs.existsSync(file)) return [];
  const lines = fs.readFileSync(file, 'utf8').split('\n').filter((line) => line.trim() !== '');
  const header = lines.shift()?.split(',') ?? [];
  return lines
    .filter((line) => /^\d/.test(line))
    .map((line) => Object.fromEntries(parseCsvLine(line).map((value, index) => [header[index], value])));
}

async function readSamples(file) {
  const samples = [];
  if (!fs.existsSync(file)) return samples;
  const input = fs.createReadStream(file).pipe(zlib.createGunzip());
  const lines = readline.createInterface({ input, crlfDelay: Infinity });
  let header = null;
  const wanted = new Set(['http_req_duration', 'http_req_failed', 'vus', 'dropped_iterations']);
  for await (const line of lines) {
    if (!header) {
      header = parseCsvLine(line);
      continue;
    }
    const metric = line.slice(0, line.indexOf(','));
    if (!wanted.has(metric)) continue;
    const row = Object.fromEntries(parseCsvLine(line).map((value, index) => [header[index], value]));
    const tags = Object.fromEntries(
      (row.extra_tags || '')
        .split('&')
        .filter(Boolean)
        .map((pair) => pair.split('=')),
    );
    samples.push({
      metric,
      ts: Number(row.timestamp),
      value: Number(row.metric_value),
      name: row.name,
      scenario: row.scenario,
      status: row.status,
      group: row.group,
      ...tags,
    });
  }
  return samples;
}

/** The seconds where the VU count is at its maximum (ramping-vus steady state). */
function steadyWindow(samples) {
  const vus = samples.filter((s) => s.metric === 'vus');
  const requests = samples.filter((s) => s.metric === 'http_req_duration' && s.workload);
  const all = { start: minOf(requests.map((s) => s.ts)), end: maxOf(requests.map((s) => s.ts)) };
  if (vus.length === 0 || requests.length === 0) return { ...all, kind: 'whole run' };
  const peak = maxOf(vus.map((s) => s.value));
  const atPeak = vus.filter((s) => s.value === peak).map((s) => s.ts);
  // Skip the first and last second of the plateau (partial seconds)
  const start = minOf(atPeak) + 1;
  const end = maxOf(atPeak) - 1;
  return end - start >= 5 ? { start, end, kind: `steady state (${peak} VUs)` } : { ...all, kind: 'whole run' };
}

function latencyBlock(durations, failures, seconds) {
  const s = stats(durations.map((d) => d.value));
  const failed = failures.filter((f) => f.value > 0).length;
  return {
    ...Object.fromEntries(Object.entries(s).map(([k, v]) => [k, k === 'count' ? v : round(v, 2)])),
    rps: round(durations.length / Math.max(1, seconds), 1),
    errorRate: failures.length ? round(failed / failures.length, 4) : null,
  };
}

function resources(rows, window) {
  const inWindow = rows.filter((r) => Number(r.ts) >= window.start && Number(r.ts) <= window.end);
  const byContainer = {};
  const apiTotalByTs = {};
  for (const row of inWindow) {
    const cpu = parseFloat(row.cpu_perc);
    const mem = toMiB((row.mem_usage || '').split('/')[0]);
    const entry = (byContainer[row.container] ??= { cpu: [], mem: [] });
    if (Number.isFinite(cpu)) entry.cpu.push(cpu);
    if (mem !== null) entry.mem.push(mem);
    if (/-api-\d+$/.test(row.container) && Number.isFinite(cpu)) {
      apiTotalByTs[row.ts] = (apiTotalByTs[row.ts] ?? 0) + cpu;
    }
  }
  const containers = Object.fromEntries(
    Object.entries(byContainer)
      .sort()
      .map(([name, v]) => [
        name,
        {
          cpuAvg: round(mean(v.cpu)),
          cpuMax: round(maxOf(v.cpu)),
          memAvgMiB: round(mean(v.mem)),
          memMaxMiB: round(maxOf(v.mem)),
        },
      ]),
  );
  const apiTotals = Object.values(apiTotalByTs);
  const apiMem = Object.entries(byContainer)
    .filter(([name]) => /-api-\d+$/.test(name))
    .map(([, v]) => mean(v.mem) ?? 0);
  return {
    containers,
    apiTotal: {
      cpuAvg: round(mean(apiTotals)),
      cpuMax: round(maxOf(apiTotals)),
      memAvgMiB: round(apiMem.reduce((a, b) => a + b, 0)),
    },
  };
}

function hostCpu(file, window) {
  if (!fs.existsSync(file)) return null;
  const rows = fs
    .readFileSync(file, 'utf8')
    .split('\n')
    .map((line) => line.trim().split(/\s+/))
    .filter((cols) => /^\d+$/.test(cols[0]) && /^\d+$/.test(cols[1]));
  // columns: ts r b swpd free buff cache si so bi bo in cs us sy id wa st [gu]
  const inWindow = rows.filter((cols) => Number(cols[0]) >= window.start && Number(cols[0]) <= window.end);
  if (inWindow.length === 0) return null;
  const col = (index) => mean(inWindow.map((cols) => Number(cols[index])));
  return { runQueueAvg: round(col(1)), userAvg: round(col(13)), systemAvg: round(col(14)), idleAvg: round(col(15)), ioWaitAvg: round(col(16)) };
}

function pgActivity(rows, window) {
  const inWindow = rows.filter((r) => Number(r.ts) >= window.start && Number(r.ts) <= window.end);
  const pick = (key) => inWindow.map((r) => Number(r[key]));
  return {
    totalAvg: round(mean(pick('total'))),
    totalMax: maxOf(pick('total')),
    activeAvg: round(mean(pick('active'))),
    activeMax: maxOf(pick('active')),
    lockWaitMax: maxOf(pick('lock_wait')),
  };
}

function pgDatabase(rows) {
  if (rows.length < 2) return null;
  const [before, after] = [rows[0], rows[rows.length - 1]];
  const delta = (key) => Number(after[key]) - Number(before[key]);
  const seconds = Math.max(1, delta('ts'));
  const hits = delta('blks_hit');
  const reads = delta('blks_read');
  return {
    transactionsPerSecond: round(delta('xact_commit') / seconds),
    cacheHitRatio: hits + reads > 0 ? round(hits / (hits + reads), 4) : null,
    blocksReadFromDisk: reads,
    rowsReturnedPerSecond: round(delta('tup_returned') / seconds),
    tempBytes: delta('temp_bytes'),
    deadlocks: delta('deadlocks'),
  };
}

function histogram(values) {
  const edges = [0, 5, 10, 15, 20, 30, 40, 50, 75, 100, 150, 200, 300, 400, 500, 750, 1000, 1500, 2000, 3000, 5000, Infinity];
  return edges.slice(0, -1).map((low, index) => ({
    fromMs: low,
    toMs: edges[index + 1],
    count: values.filter((v) => v >= low && v < edges[index + 1]).length,
  }));
}

const fmt = (value, unit = '') => (value === null || value === undefined ? 'n/a' : `${value}${unit}`);

// ----------------------------------------------------------------------------------------- digest
async function digest(outDir, rawDir) {
  const meta = Object.fromEntries(
    Object.entries(process.env)
      .filter(([key]) => key.startsWith('META_'))
      .map(([key, value]) => [key.slice(5).toLowerCase(), value]),
  );
  fs.writeFileSync(path.join(outDir, 'meta.json'), `${JSON.stringify(meta, null, 2)}\n`);

  const summaryFile = path.join(rawDir, 'summary.json');
  if (fs.existsSync(summaryFile)) {
    const summary = JSON.parse(fs.readFileSync(summaryFile, 'utf8'));
    delete summary.setup_data; // contains the JWTs from setup() — never commit tokens
    fs.writeFileSync(path.join(outDir, 'k6-summary.json'), `${JSON.stringify(summary, null, 2)}\n`);
  }

  const samples = await readSamples(path.join(rawDir, 'samples.csv.gz'));
  const window = steadyWindow(samples);
  const seconds = window.end - window.start + 1;
  const inWindow = (s) => s.ts >= window.start && s.ts <= window.end && s.workload;
  const durations = samples.filter((s) => s.metric === 'http_req_duration' && inWindow(s));
  const failures = samples.filter((s) => s.metric === 'http_req_failed' && inWindow(s));

  const endpoints = {};
  for (const name of [...new Set(durations.map((d) => d.name))].sort()) {
    endpoints[name] = latencyBlock(
      durations.filter((d) => d.name === name),
      failures.filter((f) => f.name === name),
      seconds,
    );
  }

  const levels = {};
  for (const level of [...new Set(samples.map((s) => s.load_level).filter((l) => l && l !== 'ramp'))]) {
    const d = samples.filter((s) => s.metric === 'http_req_duration' && s.load_level === level);
    const f = samples.filter((s) => s.metric === 'http_req_failed' && s.load_level === level);
    const start = minOf(d.map((s) => s.ts));
    const end = maxOf(d.map((s) => s.ts));
    const dropped = samples
      .filter((s) => s.metric === 'dropped_iterations' && s.ts >= start && s.ts <= end)
      .reduce((sum, s) => sum + s.value, 0);
    levels[level] = { targetRps: Number(level), ...latencyBlock(d, f, end - start + 1), droppedIterations: dropped };
  }

  const phases = {};
  for (const phase of ['early', 'middle', 'late']) {
    const d = samples.filter((s) => s.metric === 'http_req_duration' && s.soak_phase === phase);
    if (d.length === 0) continue;
    const f = samples.filter((s) => s.metric === 'http_req_failed' && s.soak_phase === phase);
    phases[phase] = latencyBlock(d, f, maxOf(d.map((s) => s.ts)) - minOf(d.map((s) => s.ts)) + 1);
  }

  const result = {
    label: meta.label,
    script: meta.script,
    args: meta.args,
    k6Exit: Number(meta.k6_exit),
    stack: {
      apiContainers: Number(meta.api_containers),
      loadBalancer: meta.lb === '1',
      apiCpus: meta.api_cpus,
      apiMemory: meta.api_memory,
      dbCpus: meta.db_cpus,
      dbMemory: meta.db_memory,
      logLevel: meta.log_level,
      dataset: meta.dataset,
      hostCpus: meta.host_cpus,
    },
    window: { ...window, seconds },
    reads: latencyBlock(durations, failures, seconds),
    endpoints,
    levels,
    phases,
    resources: resources(readCsv(path.join(outDir, 'docker-stats.csv')), window),
    host: hostCpu(path.join(outDir, 'vmstat.txt'), window),
    postgres: {
      connections: pgActivity(readCsv(path.join(outDir, 'pg-activity.csv')), window),
      database: pgDatabase(readCsv(path.join(outDir, 'pg-stat-database.csv'))),
    },
  };
  fs.writeFileSync(path.join(outDir, 'digest.json'), `${JSON.stringify(result, null, 2)}\n`);

  const hist = histogram(durations.map((d) => d.value));
  fs.writeFileSync(
    path.join(outDir, 'latency-histogram.csv'),
    `from_ms,to_ms,count\n${hist.map((b) => `${b.fromMs},${b.toMs},${b.count}`).join('\n')}\n`,
  );
  fs.writeFileSync(path.join(outDir, 'digest.md'), renderDigest(result));
}

function renderDigest(r) {
  const lines = [
    `# ${r.label} — ${r.script} ${r.args}`.trim(),
    '',
    `Measured in the training environment (window: ${r.window.kind}, ${r.window.seconds}s). k6 exit code ${r.k6Exit}.`,
    `Stack: ${r.stack.apiContainers} API container(s)${r.stack.loadBalancer ? ' behind nginx' : ' (direct)'}, ` +
      `API_CPUS=${r.stack.apiCpus}, API_MEMORY=${r.stack.apiMemory}, DB_CPUS=${r.stack.dbCpus}, ` +
      `LOG_LEVEL=${r.stack.logLevel}, dataset ${r.stack.dataset}, host ${r.stack.hostCpus} vCPU.`,
    '',
    '| Endpoint | Requests | RPS | Avg (ms) | P50 | P95 | P99 | Max | Error rate |',
    '|---|---|---|---|---|---|---|---|---|',
  ];
  const row = (name, b) =>
    `| ${name} | ${b.count} | ${fmt(b.rps)} | ${fmt(b.avg)} | ${fmt(b.p50)} | ${fmt(b.p95)} | ${fmt(b.p99)} | ${fmt(b.max)} | ${fmt(b.errorRate === null ? null : round(b.errorRate * 100, 2), '%')} |`;
  for (const [name, b] of Object.entries(r.endpoints)) lines.push(row(name, b));
  lines.push(row('**All reads**', r.reads));
  if (Object.keys(r.levels).length) {
    lines.push('', '| Target RPS | Achieved RPS | P50 | P95 | P99 | Error rate | Dropped iterations |', '|---|---|---|---|---|---|---|');
    for (const b of Object.values(r.levels).sort((a, b2) => a.targetRps - b2.targetRps)) {
      lines.push(
        `| ${b.targetRps} | ${fmt(b.rps)} | ${fmt(b.p50)} | ${fmt(b.p95)} | ${fmt(b.p99)} | ${fmt(b.errorRate === null ? null : round(b.errorRate * 100, 2), '%')} | ${b.droppedIterations} |`,
      );
    }
  }
  if (Object.keys(r.phases).length) {
    lines.push('', '| Soak phase | Requests | P50 | P95 | P99 | Error rate |', '|---|---|---|---|---|---|');
    for (const [phase, b] of Object.entries(r.phases)) {
      lines.push(`| ${phase} | ${b.count} | ${fmt(b.p50)} | ${fmt(b.p95)} | ${fmt(b.p99)} | ${fmt(b.errorRate)} |`);
    }
  }
  lines.push('', '| Container | CPU avg % | CPU max % | Mem avg MiB | Mem max MiB |', '|---|---|---|---|---|');
  for (const [name, c] of Object.entries(r.resources.containers)) {
    lines.push(`| ${name} | ${fmt(c.cpuAvg)} | ${fmt(c.cpuMax)} | ${fmt(c.memAvgMiB)} | ${fmt(c.memMaxMiB)} |`);
  }
  lines.push(`| **API total** | ${fmt(r.resources.apiTotal.cpuAvg)} | ${fmt(r.resources.apiTotal.cpuMax)} | ${fmt(r.resources.apiTotal.memAvgMiB)} | |`);
  if (r.host) {
    lines.push('', `Host CPU (vmstat): user ${r.host.userAvg}%, system ${r.host.systemAvg}%, idle ${r.host.idleAvg}%, iowait ${r.host.ioWaitAvg}%, run queue ${r.host.runQueueAvg}.`);
  }
  const c = r.postgres.connections;
  lines.push('', `PostgreSQL connections: total avg ${fmt(c.totalAvg)} / max ${fmt(c.totalMax)}, active avg ${fmt(c.activeAvg)} / max ${fmt(c.activeMax)}, lock waits max ${fmt(c.lockWaitMax)}.`);
  const d = r.postgres.database;
  if (d) {
    lines.push(`PostgreSQL: ${d.transactionsPerSecond} transactions/s, cache hit ratio ${d.cacheHitRatio}, ${d.blocksReadFromDisk} blocks read from disk, ${d.rowsReturnedPerSecond} rows returned/s.`);
  }
  return `${lines.join('\n')}\n`;
}

// ---------------------------------------------------------------------------------------- compare
function compare(outFile, dirs) {
  const runs = dirs.map((dir) => JSON.parse(fs.readFileSync(path.join(dir, 'digest.json'), 'utf8')));
  const metrics = [
    ['Average Response Time (ms)', (r) => r.reads.avg, 'lower'],
    ['P95 Response Time (ms)', (r) => r.reads.p95, 'lower'],
    ['P99 Response Time (ms)', (r) => r.reads.p99, 'lower'],
    ['Throughput (req/s)', (r) => r.reads.rps, 'higher'],
    ['Error Rate (%)', (r) => (r.reads.errorRate === null ? null : round(r.reads.errorRate * 100, 2)), 'lower'],
    ['API CPU, all replicas (avg %)', (r) => r.resources.apiTotal.cpuAvg, 'info'],
    ['API Memory, all replicas (MiB)', (r) => r.resources.apiTotal.memAvgMiB, 'info'],
    ['PostgreSQL CPU (avg %)', (r) => Object.entries(r.resources.containers).find(([n]) => /-postgres-\d+$/.test(n))?.[1].cpuAvg ?? null, 'info'],
    ['Host CPU idle (avg %)', (r) => r.host?.idleAvg ?? null, 'info'],
    ['DB connections (max total / max active)', (r) => `${r.postgres.connections.totalMax} / ${r.postgres.connections.activeMax}`, 'text'],
  ];
  const header = `| Metric | ${runs.map((r) => r.label).join(' | ')} | Difference (last vs first) |`;
  const lines = [
    `# Before / After — measured in the training environment`,
    '',
    ...runs.map((r) => `- **${r.label}**: ${r.stack.apiContainers} API container(s)${r.stack.loadBalancer ? ' behind nginx' : ''}, API_CPUS=${r.stack.apiCpus} each, ${r.script} ${r.args} — ${r.window.kind}, ${r.window.seconds}s`),
    '',
    header,
    `|---|${runs.map(() => '---').join('|')}|---|`,
  ];
  for (const [name, get, better] of metrics) {
    const values = runs.map(get);
    let diff = '';
    const [first, last] = [values[0], values[values.length - 1]];
    if (better !== 'text' && typeof first === 'number' && typeof last === 'number' && first !== 0) {
      const pct = ((last - first) / first) * 100;
      diff = `${pct >= 0 ? '+' : ''}${pct.toFixed(1)}%`;
    }
    lines.push(`| ${name} | ${values.map((v) => fmt(v)).join(' | ')} | ${diff} |`);
  }
  fs.writeFileSync(outFile, `${lines.join('\n')}\n`);
  console.log(lines.join('\n'));
}

const [command, ...args] = process.argv.slice(2);
if (command === 'digest') {
  await digest(args[0], args[1]);
} else if (command === 'compare') {
  compare(args[0], args.slice(1));
} else {
  console.error('usage: summarize.mjs digest <resultDir> <rawDir> | compare <out.md> <dir> <dir> [...]');
  process.exit(1);
}
