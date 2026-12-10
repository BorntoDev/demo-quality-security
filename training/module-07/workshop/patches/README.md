# Module 7 — patches for the Cases

Apply in **your own clone / workshop branch** (never commit them to main). All patches apply cleanly on `main`
(`fix-sast-triage-false-positive.patch` expects the `CASE 1` comments in the middleware, `fix-dast-login-form-post.patch` the `CASE 2` comments in `login-form.tsx`).

| Patch | Role | Effect in the pipeline |
|---|---|---|
| `fix-sast-triage-false-positive.patch` | Fix (Case 1, Case 4 step 4): documents the Semgrep false positive with a rule-specific `nosemgrep` | `sast:semgrep`: 1 finding (`request-logger.middleware.ts:28`) → 0 |
| `fix-dast-login-form-post.patch` | Fix (Case 2): `method="post"` on the login `<form>`, so a submit before JavaScript loads no longer puts the password in the URL | web lint + typecheck pass; ZAP 10024 (FAIL in `baseline-rules.tsv`) → gone, the scan passes |
| `fix-sca-effect-override.patch` | Fix (Case 3, Case 4 step 4): `overrides.effect = 3.22.1` in `apps/api/package.json` + lockfile | `sca:trivy`: HIGH 1 → passed; `npm audit` 0; API unit + e2e tests pass |

```bash
git apply training/module-07/workshop/patches/<patch>      # apply
git apply -R training/module-07/workshop/patches/<patch>   # undo
```
