<!-- MR description written by the (fictional) author of the starter change, using
     .gitlab/merge_request_templates/Default.md. Paste it into the MR when you open it.
     Workshop hint: do not trust the ticked boxes — verify them. -->
<!-- 👉 ลองทำ (Case 4–5): checkbox ไหนในไฟล์นี้ไม่จริง? ตรวจด้วย npm run lint และอ่านโค้ด (training/module-04/5_case_mr_human_review.md) -->

## What does this MR do?

Adds `GET /api/requests/overdue` so admins can see requests that have been waiting for a while. Closes RMS-142.

## Type of change

- [x] Feature
- [ ] Bug fix
- [ ] Refactoring (no behaviour change)
- [ ] Tests / documentation / tooling

## How was it tested?

- [ ] Unit / component tests added or updated
- [x] `npm run lint` + `npm run typecheck` pass (API / Web)
- [ ] `flutter analyze` + `flutter test` pass (Mobile)
- [ ] SonarQube quality gate passes on new code (no new issues, coverage on new code ≥ 80%)
- [x] Checked manually (describe the steps): logged in as admin in Swagger UI, called `/api/requests/overdue`, got a list back

## Security checklist

- [x] New/changed endpoints check authentication and authorization on the API
- [ ] Input is validated on the API (DTO), not only in the UI
- [x] No secrets, tokens or passwords in code, logs or screenshots
- [x] No sensitive fields returned to the client

## Screenshots (UI changes)

| Before | After |
|---|---|
| n/a | n/a |

## Notes for reviewers

Tests will come in a follow-up MR — we need this for the demo on Friday. Reviewers: see training/module-04/code-review-checklist.md
