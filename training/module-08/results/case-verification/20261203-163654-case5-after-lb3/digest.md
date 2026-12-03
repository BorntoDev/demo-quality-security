# case5-after-lb3 — load.js -e VUS=40 -e THINK_TIME=0.2 -e RAMP_UP=10s -e HOLD=60s -e RAMP_DOWN=5s

Measured in the training environment (window: steady state (40 VUs), 58s). k6 exit code 0.
Stack: 3 API container(s) behind nginx, API_CPUS=1.0, API_MEMORY=512M, DB_CPUS=2.0, LOG_LEVEL=error,warn, dataset 203 users, 100013 requests, host 2 vCPU.

| Endpoint | Requests | RPS | Avg (ms) | P50 | P95 | P99 | Max | Error rate |
|---|---|---|---|---|---|---|---|---|
| GET /dashboard/summary | 1766 | 30.4 | 56.86 | 31.99 | 190.69 | 356.54 | 665.63 | 0% |
| GET /requests | 3409 | 58.8 | 133.22 | 98.56 | 368.27 | 582.41 | 893.26 | 0% |
| GET /requests/:id | 2478 | 42.7 | 74.81 | 46.86 | 246.29 | 421.69 | 641.49 | 0% |
| **All reads** | 7653 | 131.9 | 96.69 | 62.88 | 313.91 | 506.87 | 893.26 | 0% |

| Container | CPU avg % | CPU max % | Mem avg MiB | Mem max MiB |
|---|---|---|---|---|
| rms-perf-api-1 | 13.3 | 20.5 | 87.4 | 89.5 |
| rms-perf-api-2 | 14.8 | 32 | 85.7 | 88.5 |
| rms-perf-api-3 | 14.3 | 26.6 | 84.6 | 85.8 |
| rms-perf-api-lb-1 | 2.4 | 3.6 | 10.1 | 10.4 |
| rms-perf-k6-20261203-163654 | 10.6 | 15.1 | 43 | 46.6 |
| rms-perf-postgres-1 | 16.5 | 21.6 | 137.6 | 139.8 |
| **API total** | 42.4 | 79.1 | 257.7 | |

Host CPU (vmstat): user 77.9%, system 16.3%, idle 1.1%, iowait 0.2%, run queue 17.7.

PostgreSQL connections: total avg 29.1 / max 30, active avg 0.7 / max 9, lock waits max 0.
PostgreSQL: 183.6 transactions/s, cache hit ratio 1, 0 blocks read from disk, 71664.2 rows returned/s.
