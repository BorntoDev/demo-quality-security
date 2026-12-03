# stress-user-lb1 — stress.js -e START_RATE=50 -e STEP_RATE=50 -e STEPS=7 -e STEP_DURATION=30s -e STEP_RAMP=5s -e MAX_VUS=150

Measured in the training environment (window: steady state (150 VUs), 146s). k6 exit code 99.
Stack: 1 API container(s) behind nginx, API_CPUS=1.0, API_MEMORY=512M, DB_CPUS=2.0, LOG_LEVEL=error,warn, dataset 203 users, 100010 requests, host 2 vCPU.

| Endpoint | Requests | RPS | Avg (ms) | P50 | P95 | P99 | Max | Error rate |
|---|---|---|---|---|---|---|---|---|
| GET /dashboard/summary | 6653 | 45.6 | 288.68 | 278.98 | 721.64 | 947.54 | 1396.05 | 0% |
| GET /requests | 16944 | 116.1 | 333.51 | 345.85 | 780.73 | 1056.88 | 1468.3 | 0% |
| GET /requests/:id | 10243 | 70.2 | 564.66 | 600.47 | 1337.93 | 1876.27 | 2131.64 | 0% |
| **All reads** | 33840 | 231.8 | 394.66 | 367.48 | 1067.01 | 1621.1 | 2131.64 | 0% |

| Target RPS | Achieved RPS | P50 | P95 | P99 | Error rate | Dropped iterations |
|---|---|---|---|---|---|---|
| 50 | 48.4 | 4.94 | 12.08 | 27.64 | 0% | 0 |
| 100 | 96.8 | 4.52 | 28.33 | 104.45 | 0% | 0 |
| 150 | 121.3 | 131.9 | 1752.79 | 2051.88 | 0% | 526 |
| 200 | 198.7 | 60.11 | 678.18 | 1132.12 | 0% | 38 |
| 250 | 209 | 576.86 | 1072.78 | 1177.99 | 0% | 1072 |
| 300 | 281.8 | 14.32 | 517.58 | 1008.64 | 0% | 264 |
| 350 | 243.4 | 506.55 | 1086.98 | 1309.98 | 0% | 3034 |

| Container | CPU avg % | CPU max % | Mem avg MiB | Mem max MiB |
|---|---|---|---|---|
| rms-perf-api-1 | 54.1 | 84.8 | 122.2 | 124.3 |
| rms-perf-api-lb-1 | 4 | 6.3 | 9.7 | 10.5 |
| rms-perf-k6-20261203-155200 | 25.2 | 43.2 | 116.6 | 132.1 |
| rms-perf-postgres-1 | 26.4 | 45.1 | 104.7 | 105.8 |
| **API total** | 54.1 | 84.8 | 122.2 | |

Host CPU (vmstat): user 73.2%, system 14.5%, idle 8%, iowait 0.1%, run queue 7.3.

PostgreSQL connections: total avg 10 / max 10, active avg 0.2 / max 2, lock waits max 0.
PostgreSQL: 272.5 transactions/s, cache hit ratio 1, 23 blocks read from disk, 112040.4 rows returned/s.
