# harness-sanity — load.js -e VUS=1 -e RAMP_UP=2s -e HOLD=8s -e RAMP_DOWN=1s --scenario list_requests,request_detail

Measured in the training environment (window: steady state (2 VUs), 7s). k6 exit code 0.
Stack: 0 API container(s) behind nginx, API_CPUS=1.0, API_MEMORY=512M, DB_CPUS=2.0, LOG_LEVEL=error,warn, dataset 3 users, 10 requests, host 2 vCPU.

| Endpoint | Requests | RPS | Avg (ms) | P50 | P95 | P99 | Max | Error rate |
|---|---|---|---|---|---|---|---|---|
| GET /requests | 13 | 1.9 | 7.55 | 6.58 | 12.2 | 13.07 | 13.29 | 0% |
| GET /requests/:id | 14 | 2 | 5.57 | 4.94 | 8.28 | 10.37 | 10.9 | 0% |
| **All reads** | 27 | 3.9 | 6.52 | 5.76 | 11.45 | 12.82 | 13.29 | 0% |

| Container | CPU avg % | CPU max % | Mem avg MiB | Mem max MiB |
|---|---|---|---|---|
| rms-api-1 | 1.7 | 1.7 | 75.1 | 75.1 |
| rms-postgres-1 | 0.5 | 0.5 | 42.9 | 42.9 |
| rms-web-1 | 0 | 0 | 42.6 | 42.6 |
| **API total** | 1.7 | 1.7 | 75.1 | |

Host CPU (vmstat): user 5%, system 2.8%, idle 91.3%, iowait 0%, run queue 0.

PostgreSQL connections: total avg 3 / max 3, active avg 0 / max 0, lock waits max 0.
PostgreSQL: 5.2 transactions/s, cache hit ratio 0.9983, 5 blocks read from disk, 173.5 rows returned/s.
