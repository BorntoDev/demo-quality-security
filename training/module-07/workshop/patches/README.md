# Module 7 — patches for the Cases

Apply in **your own clone / workshop branch** (never commit them to main). All patches apply cleanly on `main`
(`fix-sast-triage-false-positive.patch` expects the `CASE 1` comments in the middleware, `fix-dast-login-form-post.patch` the `CASE 2` comments in `login-form.tsx`).

| Patch | Role | Effect in the pipeline |
|---|---|---|
| `mr-a-request-detail-shortcut.patch` | MR scenario (Case 5 step 5, Case 4 step 6): "skip the extra permission lookup" in `RequestsService.getById()` | lint and typecheck pass; the Module 4 unit spec `requests.service.visibility.spec.ts` fails (1 failed, 9 passed); `api:security-regression` fails at `[SEC-AUTHZ-02]` (`expected 404, got 200`) |
| `fix-sast-triage-false-positive.patch` | Fix (Case 1, Case 5 step 7): documents the Semgrep false positive with a rule-specific `nosemgrep` | `sast:semgrep`: 1 finding (`request-logger.middleware.ts:28`) → 0 |
| `fix-dast-login-form-post.patch` | Fix (Case 2): `method="post"` on the login `<form>`, so a submit before JavaScript loads no longer puts the password in the URL | web lint + typecheck pass. Expected: ZAP 10024 (FAIL in `baseline-rules.tsv`) → gone — **not yet run** |
| `fix-sca-effect-override.patch` | Fix (Case 3, Case 5 step 7): `overrides.effect = 3.22.1` in `apps/api/package.json` + lockfile | `sca:trivy`: HIGH 1 → passed; `npm audit` 0; API unit + e2e tests pass |

```bash
git apply training/module-07/workshop/patches/<patch>      # apply
git apply -R training/module-07/workshop/patches/<patch>   # undo
```
