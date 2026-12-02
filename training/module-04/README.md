# Module 4 — Code Quality & Code Review

## Static analysis ที่ตั้งค่าไว้แล้ว

| App | คำสั่ง | Config |
|---|---|---|
| API | `npm run lint` · `npm run typecheck` · `npm run lint:report` (JSON สำหรับ SonarQube) | `apps/api/eslint.config.js`, `tsconfig.json` (strict) |
| Web | `npm run lint` · `npm run typecheck` · `npm run lint:report` | `apps/web/eslint.config.mjs` (Next.js + React Hooks + jsx-a11y) |
| Mobile | `flutter analyze` | `apps/mobile/analysis_options.yaml` (strict-casts / strict-inference / strict-raw-types) |

## SonarQube

`sonar-project.properties` ที่ root กำหนด sources, tests, exclusions, coverage (`lcov.info`) และ ESLint report ไว้แล้ว

```bash
# 1) สร้าง report
(cd apps/api && npm run test:cov && npm run lint:report)
(cd apps/web && npm run test:cov && npm run lint:report)
# 2) รัน scanner (SonarQube server + token จากผู้สอน)
docker run --rm -v "$PWD:/usr/src" -e SONAR_HOST_URL=http://host.docker.internal:9000 -e SONAR_TOKEN=<token> sonarsource/sonar-scanner-cli
```

> Quality Gate ฉบับสมบูรณ์เป็นเนื้อหา Workshop (ยังไม่ได้ตั้งค่า)

## Merge Request Workshop

- Template: [`.gitlab/merge_request_templates/Default.md`](../../.gitlab/merge_request_templates/Default.md) — GitLab แสดงให้อัตโนมัติเมื่อสร้าง MR
- Checklist สำหรับผู้ Review: [`code-review-checklist.md`](code-review-checklist.md)

## Code Smell Examples (พื้นที่สำหรับ Workshop)

โฟลเดอร์ `code-smells/` เตรียมไว้สำหรับตัวอย่างที่ผู้สอนจะเพิ่มใน Workshop เช่น Long Method, Duplicated Code, Magic Numbers, Primitive Obsession, Feature Envy
โค้ดใน `apps/` ตั้งใจเขียนให้ "สะอาด" เป็นจุดเปรียบเทียบ เช่น

| หลักการ | ตัวอย่างในโค้ด |
|---|---|
| Single Responsibility | Controller / Service / Repository แยกกัน (`apps/api/src/requests/`) |
| No magic numbers / strings | `REQUEST_LIMITS`, `REQUEST_MESSAGES` (`request.rules.ts`) |
| Pure functions สำหรับ business rules | `decideReview()` (`review.ts`) |
| Explicit mapping (ไม่ส่ง entity ออก API ตรง ๆ) | `toRequestResponse()` (`request.mapper.ts`) |
| Discriminated union สำหรับ state | `QueryState<T>` (`apps/web/src/lib/use-api-query.ts`), `AsyncState<T>` (mobile) |
