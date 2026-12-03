# Security regression tests (`test/security/`)

Integration tests that lock in security behaviour of the API, so a fixed (or never-present)
vulnerability cannot come back unnoticed. They boot the real Nest application (`configureApp`:
guards, `ValidationPipe`, `AllExceptionsFilter`, Helmet) against a real PostgreSQL database.

```bash
# needs a migrated + seeded database in DATABASE_URL (never the production database)
npm run test:security                                   # only this folder
npm run test:e2e                                        # this folder + test/app.e2e-spec.ts
```

Hands-on: `training/module-07/4_case_security_regression_test.md` (Module 7.3) — one-command local runner:
`training/module-07/scripts/run-security-regression.sh`.

## Conventions

| Rule | Why |
|---|---|
| One `describe('[ID] behaviour that must hold', …)` per finding / control | The ID links the test to the finding, the report and the MR |
| IDs: `SEC-<AREA>-<NN>` — `AUTHN`, `AUTHZ`, `WF` (workflow), `INPUT`, `INFO` | Stable names to search for in CI logs and JUnit reports |
| Expected status codes come from the code (guards, services, filter), not from assumptions | RMS answers **404** (not 403) for another user's request on purpose |
| Every test creates the data it changes (`createRequestAs`) | Tests never depend on, or modify, specific seed rows |
| Assert the **effect** as well as the status (e.g. status is still `PENDING`) | A 403 that still changed the data is not a fix |
| File name: `<area>.e2e-spec.ts` in this folder | Picked up by `vitest.config.e2e.ts` (`test/**/*.e2e-spec.ts`) |

## Catalogue

| ID | Expected behaviour | Source of truth | File |
|---|---|---|---|
| SEC-AUTHN-01 | No token → **401** on every non-public route | `JwtAuthGuard`, `@Public()` | `authentication.e2e-spec.ts` |
| SEC-AUTHN-02 | Garbage / foreign-secret / `alg: none` / expired / wrong-audience token → **401** | `AuthModule` (`algorithms: ['HS256']`, issuer, audience) | `authentication.e2e-spec.ts` |
| SEC-AUTHN-03 | Unknown email and wrong password → same **401** message | `AuthService.login` | `authentication.e2e-spec.ts` |
| SEC-AUTHZ-01 | USER approve/reject → **403**, request stays `PENDING`; ADMIN create → **403** | `RolesGuard` + `@Roles()` (and the service re-checks) | `access-control.e2e-spec.ts` |
| SEC-AUTHZ-02 | Another user's request → **404**, same shape as a missing id; list shows own requests only | `RequestsService.findVisibleRequest`, `requestScopeFor` | `access-control.e2e-spec.ts` |
| SEC-WF-01 | Reviewing a reviewed request → **409**, status unchanged; 5 concurrent approvals → one 200 + four 409; the repository's conditional `UPDATE` refuses a second review | `decideReview`, `applyReview` (`UPDATE … WHERE status = 'PENDING'`) | `access-control.e2e-spec.ts` |
| SEC-INPUT-01 | Mass assignment (`status`, `createdById`) → **400** | `ValidationPipe` `forbidNonWhitelisted` | `input-and-disclosure.e2e-spec.ts` |
| SEC-INPUT-02 | Bad ids → **400**; long title / pageSize > 100 → **400**; body > 50kb → **413**; SQL in search is plain text | `ParseIdPipe`, DTOs, `app.setup.ts`, Prisma | `input-and-disclosure.e2e-spec.ts` |
| SEC-INFO-01 | No password hash in any response; single error format; Helmet headers | `request.mapper.ts`, `AllExceptionsFilter`, `helmet()` | `input-and-disclosure.e2e-spec.ts` |

## Hook for Module 6 findings

Module 6 (Application Security) can add the vulnerabilities it demonstrates **without editing this
folder's existing files**:

1. Add a new file `test/security/m06-<short-name>.e2e-spec.ts` (picked up automatically).
2. Name each block `describe('[M06-<NN>] <what must hold after the fix>', …)` and reuse `./support.js`
   (`startApp`, `loginAs`, `createRequestAs`, `bearer`, `ERROR_BODY_KEYS`).
3. Add a row to the catalogue above (ID, expected behaviour, source of truth, file).
4. The test must **pass on the secure base application** and **fail on the vulnerable version** —
   that is what proves it detects the vulnerability. The suite boots the app from `src/`, so
   "the vulnerable version" means: apply the Module 6 vulnerable patch (or check out its workshop
   branch) in a throw-away clone, run `npm run test:security` there, and see the `M06-` test fail.
