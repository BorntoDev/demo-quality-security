# Before / After — measured in the training environment

- **before-lb1-user-vus40**: 1 API container(s) behind nginx, API_CPUS=1.0 each, load.js -e VUS=40 -e THINK_TIME=0.2 -e RAMP_UP=15s -e HOLD=2m -e RAMP_DOWN=5s — steady state (40 VUs), 118s
- **after-lb3-user-vus40**: 3 API container(s) behind nginx, API_CPUS=1.0 each, load.js -e VUS=40 -e THINK_TIME=0.2 -e RAMP_UP=15s -e HOLD=2m -e RAMP_DOWN=5s — steady state (40 VUs), 118s

| Metric | before-lb1-user-vus40 | after-lb3-user-vus40 | Difference (last vs first) |
|---|---|---|---|
| Average Response Time (ms) | 13.47 | 15.86 | +17.7% |
| P95 Response Time (ms) | 48.76 | 49.57 | +1.7% |
| P99 Response Time (ms) | 107.42 | 122.35 | +13.9% |
| Throughput (req/s) | 186.3 | 184 | -1.2% |
| Error Rate (%) | 0 | 0 |  |
| API CPU, all replicas (avg %) | 39.9 | 56.2 | +40.9% |
| API Memory, all replicas (MiB) | 114.5 | 310.9 | +171.5% |
| PostgreSQL CPU (avg %) | 21.1 | 24.1 | +14.2% |
| Host CPU idle (avg %) | 48.4 | 38.4 | -20.7% |
| DB connections (max total / max active) | 10 / 1 | 30 / 2 |  |
