# case5-before-lb1 — load.js -e VUS=40 -e THINK_TIME=0.2 -e RAMP_UP=10s -e HOLD=60s -e RAMP_DOWN=5s

Measured in the training environment (window: steady state (40 VUs), 59s). k6 exit code 0.
Stack: 1 API container(s) behind nginx, API_CPUS=1.0, API_MEMORY=512M, DB_CPUS=2.0, LOG_LEVEL=error,warn, dataset 203 users, 100013 requests, host 2 vCPU.

| Endpoint | Requests | RPS | Avg (ms) | P50 | P95 | P99 | Max | Error rate |
|---|---|---|---|---|---|---|---|---|
| GET /dashboard/summary | 1906 | 32.3 | 45.3 | 19.85 | 161.5 | 296.8 | 480.17 | 0% |
| GET /requests | 4095 | 69.4 | 85.82 | 50.98 | 255.7 | 397.1 | 715.25 | 0% |
| GET /requests/:id | 2597 | 44 | 70.36 | 31.93 | 253.06 | 392.59 | 576.51 | 0% |
| **All reads** | 8598 | 145.7 | 72.17 | 37.8 | 241.83 | 383.23 | 715.25 | 0% |

| Container | CPU avg % | CPU max % | Mem avg MiB | Mem max MiB |
|---|---|---|---|---|
| rms-perf-api-1 | 39.6 | 47.5 | 94.3 | 96.3 |
| rms-perf-api-lb-1 | 3 | 3.9 | 9.5 | 9.9 |
| rms-perf-k6-20261203-163508 | 14 | 18.1 | 46.3 | 49.1 |
| rms-perf-postgres-1 | 19.3 | 23 | 97.2 | 97.5 |
| **API total** | 39.6 | 47.5 | 94.3 | |

Host CPU (vmstat): user 76.4%, system 17%, idle 2.5%, iowait 0.8%, run queue 9.

PostgreSQL connections: total avg 10 / max 10, active avg 0.2 / max 1, lock waits max 0.
PostgreSQL: 182.7 transactions/s, cache hit ratio 1, 12 blocks read from disk, 74246.1 rows returned/s.
