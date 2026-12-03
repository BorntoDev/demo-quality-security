# Before / After — measured in the training environment

- **case5-before-lb1**: 1 API container(s) behind nginx, API_CPUS=1.0 each, load.js -e VUS=40 -e THINK_TIME=0.2 -e RAMP_UP=10s -e HOLD=60s -e RAMP_DOWN=5s — steady state (40 VUs), 59s
- **case5-after-lb3**: 3 API container(s) behind nginx, API_CPUS=1.0 each, load.js -e VUS=40 -e THINK_TIME=0.2 -e RAMP_UP=10s -e HOLD=60s -e RAMP_DOWN=5s — steady state (40 VUs), 58s

| Metric | case5-before-lb1 | case5-after-lb3 | Difference (last vs first) |
|---|---|---|---|
| Average Response Time (ms) | 72.17 | 96.69 | +34.0% |
| P95 Response Time (ms) | 241.83 | 313.91 | +29.8% |
| P99 Response Time (ms) | 383.23 | 506.87 | +32.3% |
| Throughput (req/s) | 145.7 | 131.9 | -9.5% |
| Error Rate (%) | 0 | 0 |  |
| API CPU, all replicas (avg %) | 39.6 | 42.4 | +7.1% |
| API Memory, all replicas (MiB) | 94.3 | 257.7 | +173.3% |
| PostgreSQL CPU (avg %) | 19.3 | 16.5 | -14.5% |
| Host CPU idle (avg %) | 2.5 | 1.1 | -56.0% |
| DB connections (max total / max active) | 10 / 1 | 30 / 9 |  |
