# Design System

Web และ Flutter ใช้ Design Language เดียวกัน — token ด้านล่างถูกประกาศซ้ำใน 2 ที่ และต้องแก้คู่กันเสมอ

| Platform | ไฟล์ |
|---|---|
| Web | `apps/web/src/app/globals.css` (`@theme` → Tailwind utilities เช่น `bg-brand-crimson`, `text-ink-muted`) |
| Flutter | `apps/mobile/lib/core/theme/app_tokens.dart` (`AppColors`, `AppGradients`, `AppSpacing`, `AppRadius`) + `app_theme.dart` |

## Color palette

| Token | Hex | Usage |
|---|---|---|
| Soft Pink | `#FFDBE8` | Subtle background, **selected state** (nav item, chip) |
| Pink | `#FF94B2` | Secondary accent — ตกแต่งเท่านั้น (contrast ต่ำ ห้ามใช้เป็นสีตัวอักษรบนพื้นขาว) |
| Coral Red | `#F24455` | Accent / interactive — icon, ตัวอักษรขนาดใหญ่ (3.7:1) |
| Crimson | `#E5203A` | **Primary** — ปุ่มหลัก, link (4.6:1 บนขาว — ผ่าน AA พอดี; บนพื้นชมพูอ่อนใช้ Burgundy แทนสำหรับตัวอักษร) |
| Burgundy | `#660F24` | Sidebar, heading, dark accent |
| Deep Burgundy | `#2B0013` | Dark surface, **primary text** (18.9:1 บนขาว) |

### Semantic

| Token | Hex | Contrast |
|---|---|---|
| ink | `#2B0013` | 18.9:1 |
| ink-muted (secondary text) | `#6B5260` | 7.0:1 |
| ink-subtle (caption, placeholder) | `#7D6772` | 5.2:1 (4.9:1 บน canvas) |
| canvas (page background) | `#FCF8FA` | — |
| surface (card) | `#FFFFFF` | — |
| line / line-strong (border) | `#F0E3E9` / `#E2CFD8` | — |

### Status — สีสื่อความหมาย (ไม่ใช่สีแบรนด์) + ไอคอน + ข้อความเสมอ

| Status | Background | Text | Icon |
|---|---|---|---|
| Pending (Amber) | `#FFF7E6` | `#8A4B00` (6.4:1) | Clock |
| Approved (Green) | `#ECFDF3` | `#106B3A` (6.3:1) | Check circle |
| Rejected (Red) | `#FEF1F2` | `#B4162C` (6.2:1) | X circle |

ปุ่ม Approve `#15803D` (ตัวอักษรขาว 5.0:1) · ปุ่ม Confirm rejection `#B4162C` (6.8:1)

## Gradients

| Gradient | Colors | ใช้ที่ |
|---|---|---|
| 1 | Soft Pink → Pink | Avatar, empty-state bubble, ตัวอักษรเน้นบนพื้นเข้ม |
| 2 | Soft Pink → Pink → Coral → Crimson | แถบ accent บน card ("What happens next?") |
| 3 | Pink → Coral → Crimson → Burgundy | Logo tile, แถบบน Review panel, icon tile ของ Total card |
| 4 | Burgundy → Deep Burgundy | **Sidebar (web), Login hero, Dashboard header (mobile)** |

กติกา: ใช้ gradient เป็น accent เท่านั้น ไม่ใช้กับทุก component และไม่วางตัวอักษรขนาดเล็กบน gradient 1–3

## Typography

Inter (web: `next/font/google`, mobile: bundled ใน `assets/fonts`, OFL license) — weight 400 / 500 / 600 / 700

## Spacing & Radius

- Spacing: 4-point scale — 4, 8, 12, 16, 24, 32
- Radius: sm 8 (input) · md 12 (button, badge) · lg 16 (card) · xl 24 (hero / header)
- Shadow: minimal (`shadow-card`) + border `line`

## Accessibility rules

ค่า contrast ทั้งหมดคำนวณตามสูตร WCAG 2.x (AA: ตัวอักษรปกติ ≥ 4.5:1, ตัวอักษรใหญ่ / UI component ≥ 3:1)


- ทุก input มี label ที่ผูกกัน, validation error มี `role="alert"` (web) / announce (Flutter semantics)
- ปุ่มทุกปุ่มมี accessible name (ปุ่ม icon-only ใช้ `aria-label`)
- Selected nav item: Burgundy บน Soft Pink (10:1) · ตัวอักษรบน Sidebar: ขาว / Pink บน Burgundy (≥ 6.1:1)
- Focus ring มองเห็นได้ (`:focus-visible` สี Crimson)
- ไม่สื่อความหมายด้วยสีอย่างเดียว (status = icon + text + color)
- รองรับ `prefers-reduced-motion`
