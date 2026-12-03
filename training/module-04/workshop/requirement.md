# RMS-142 — Overdue requests for admins

> Training requirement for the Module 4 Merge Request Workshop. Reviewers compare the MR against **this** text.

**As an** ADMIN **I want** to see the pending requests that have waited too long **so that** I can review them first.

## Acceptance criteria

1. `GET /api/requests/overdue?days=N` returns requests that are **PENDING** and were created **at least N days ago**
   (`createdAt <= now − N days`). APPROVED and REJECTED requests are never overdue.
2. `days` is optional: an integer from **1 to 30**, default **3**. Any other value returns **400 Validation failed**
   in the same format as the other endpoints (`{ "message": "Validation failed", "errors": { "days": "…" } }`).
3. Sorted **oldest first**, at most **50** items.
4. Only **ADMIN** may call it. A USER gets **403** — the list contains other people's requests.
5. Items use the existing request response format (`RequestResponseDto`, the same as `GET /api/requests/:id`).
6. Must stay fast with the performance dataset (`npm run db:seed:perf`, 10,000 requests): no full table loads.
7. Automated tests for the new behaviour. SonarQube quality gate (Sonar way) passes on new code
   (no new issues, coverage on new code ≥ 80%).

## Out of scope

Web and mobile screens (a later story). Only the API endpoint is part of this MR.
