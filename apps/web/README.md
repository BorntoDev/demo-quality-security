# RMS Web (Next.js)

```bash
cp .env.example .env.local    # API_URL=http://localhost:4000/api
npm install
npm run dev                   # http://localhost:3000
```

| คำสั่ง | |
|---|---|
| `npm test` / `npm run test:cov` | Vitest + React Testing Library + MSW (`src/**/*.test.tsx`) |
| `npm run test:e2e` | Playwright (`e2e/`) — รันระบบก่อน, ครั้งแรก `npx playwright install chromium` |
| `npm run lint` · `npm run typecheck` · `npm run build` | |

## How authentication works (BFF)

```text
Browser ──(/api/* + httpOnly cookie)──▶ Next.js route handlers ──(Bearer JWT)──▶ NestJS API
```

- `src/app/api/auth/login/route.ts` — ส่ง credential ไป API แล้วเก็บ JWT ใน cookie `rms_session` (httpOnly, SameSite=Lax)
- `src/app/api/[...path]/route.ts` — proxy เฉพาะ route ใน allowlist + แนบ token
- `src/proxy.ts` — redirect ตาม role (UX เท่านั้น); `layout.tsx` ของแต่ละกลุ่มตรวจซ้ำฝั่ง server; API ตรวจจริงทุก request

## Structure

```text
src/
├── app/            routes (บาง ๆ) + BFF route handlers + globals.css (design tokens)
├── proxy.ts        route guard
├── components/     ui/ (Button, fields, Card, Alert, ...) · layout/ (AppShell, Brand, StatusPage)
├── features/       auth/ · requests/ · dashboard/   (api client, validation, components)
├── lib/            http client (ApiError), useApiQuery, formatters
└── test/           setup, MSW server, fixtures
```
