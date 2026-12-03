# after-lb3-user-vus40 — load.js -e VUS=40 -e THINK_TIME=0.2 -e RAMP_UP=15s -e HOLD=2m -e RAMP_DOWN=5s

Measured in the training environment (window: steady state (40 VUs), 118s). k6 exit code 0.
Stack: 3 API container(s) behind nginx, API_CPUS=1.0, API_MEMORY=512M, DB_CPUS=2.0, LOG_LEVEL=error,warn, dataset 203 users, 100010 requests, host 2 vCPU.

| Endpoint | Requests | RPS | Avg (ms) | P50 | P95 | P99 | Max | Error rate |
|---|---|---|---|---|---|---|---|---|
| GET /dashboard/summary | 4467 | 37.9 | 9.74 | 5.06 | 29.45 | 79.28 | 456.38 | 0% |
| GET /requests | 10605 | 89.9 | 20.92 | 12.58 | 62.9 | 138.91 | 529.27 | 0% |
| GET /requests/:id | 6642 | 56.3 | 11.89 | 6.27 | 35.33 | 92.77 | 492.04 | 0% |
| **All reads** | 21714 | 184 | 15.86 | 8.69 | 49.57 | 122.35 | 529.27 | 0% |

| Container | CPU avg % | CPU max % | Mem avg MiB | Mem max MiB |
|---|---|---|---|---|
| rms-perf-api-1 | 18 | 27.5 | 142.3 | 144.2 |
| rms-perf-api-2 | 18.8 | 25.7 | 84.1 | 86.8 |
| rms-perf-api-3 | 19.4 | 27.4 | 84.6 | 86.6 |
| rms-perf-api-lb-1 | 4 | 4.4 | 8.1 | 8.4 |
| rms-perf-k6-20261203-160008 | 17.9 | 21.2 | 41.8 | 44.3 |
| rms-perf-postgres-1 | 24.1 | 31.2 | 135.7 | 147.2 |
| **API total** | 56.2 | 74 | 310.9 | |

Host CPU (vmstat): user 45.4%, system 12%, idle 38.4%, iowait 0%, run queue 4.9.

PostgreSQL connections: total avg 24.9 / max 30, active avg 0.2 / max 2, lock waits max 0.
PostgreSQL: 262.6 transactions/s, cache hit ratio 1, 0 blocks read from disk, 107943.5 rows returned/s.
