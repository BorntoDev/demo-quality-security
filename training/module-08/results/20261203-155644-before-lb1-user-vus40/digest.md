# before-lb1-user-vus40 — load.js -e VUS=40 -e THINK_TIME=0.2 -e RAMP_UP=15s -e HOLD=2m -e RAMP_DOWN=5s

Measured in the training environment (window: steady state (40 VUs), 118s). k6 exit code 0.
Stack: 1 API container(s) behind nginx, API_CPUS=1.0, API_MEMORY=512M, DB_CPUS=2.0, LOG_LEVEL=error,warn, dataset 203 users, 100010 requests, host 2 vCPU.

| Endpoint | Requests | RPS | Avg (ms) | P50 | P95 | P99 | Max | Error rate |
|---|---|---|---|---|---|---|---|---|
| GET /dashboard/summary | 4514 | 38.3 | 7.87 | 3.88 | 26.38 | 67.24 | 219.53 | 0% |
| GET /requests | 10793 | 91.5 | 17.42 | 9.78 | 61.8 | 114.05 | 243.89 | 0% |
| GET /requests/:id | 6681 | 56.6 | 10.9 | 5.02 | 39.79 | 104.35 | 248.58 | 0% |
| **All reads** | 21988 | 186.3 | 13.47 | 6.83 | 48.76 | 107.42 | 248.58 | 0% |

| Container | CPU avg % | CPU max % | Mem avg MiB | Mem max MiB |
|---|---|---|---|---|
| rms-perf-api-1 | 39.9 | 47.8 | 114.5 | 116.7 |
| rms-perf-api-lb-1 | 3.8 | 4.6 | 8.1 | 8.3 |
| rms-perf-k6-20261203-155644 | 17.3 | 21.3 | 41.8 | 45.1 |
| rms-perf-postgres-1 | 21.1 | 25.6 | 105 | 105.4 |
| **API total** | 39.9 | 47.8 | 114.5 | |

Host CPU (vmstat): user 37.5%, system 10.9%, idle 48.4%, iowait 0%, run queue 2.2.

PostgreSQL connections: total avg 10 / max 10, active avg 0.1 / max 1, lock waits max 0.
PostgreSQL: 262.5 transactions/s, cache hit ratio 1, 0 blocks read from disk, 107457.3 rows returned/s.
