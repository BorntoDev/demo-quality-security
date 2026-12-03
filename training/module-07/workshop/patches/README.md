# Workshop 7.5 — patches

Apply in **your workshop branch** (never on main). All patches apply cleanly on `d20ca9f` and on `training/m07`.

| Patch | Role | Effect in the pipeline (checked in the sandbox) |
|---|---|---|
| `mr-a-request-detail-shortcut.patch` | MR scenario (Step 5): "skip the extra permission lookup" in `RequestsService.getById()` | lint, typecheck, unit tests pass; `api:security-regression` fails at `[SEC-AUTHZ-02]` (`expected 404, got 200`) |
| `fix-sast-triage-false-positive.patch` | Fix (Step 7): documents the Semgrep false positive with a rule-specific `nosemgrep` | `sast:semgrep`: 1 finding → 0 |
| `fix-sca-effect-override.patch` | Fix (Step 7): `overrides.effect = 3.22.1` in `apps/api/package.json` + lockfile | `sca:trivy`: HIGH 1 → passed; `npm audit` 0; API unit 7 + e2e tests pass |

```bash
git apply training/module-07/workshop/patches/<patch>      # apply
git apply -R training/module-07/workshop/patches/<patch>   # undo
```
