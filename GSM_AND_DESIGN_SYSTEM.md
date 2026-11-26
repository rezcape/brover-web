# BROVER DESIGN SYSTEM, GSM & DASHBOARD V2 ROADMAP

> **Context:** Master design system, tokens, brand guidelines, UI component specifications, and progressive section map for the **BROVER** Next.js PWA (`Hackathon Deep Tech UNJ 2026 - Jalur D-FARM UNJ - Tim Asprak`).
> **Figma Source File:** `cc08MPPNVNXnqz8H982JGd` (`UNJ`) + Adapted Craft References: `Fairm` (`pRAGLaUGJCPxlf0WAZhWZc`) & `biobot.farm 2.0` (`LTYcCt84rnWsKycEyN213O`).

---

## 1. Progressive Build Roadmap (`Dashboard v2` — Page `32:151`)

Navigation in **Dashboard v2** is streamlined into **3 primary tabs** (`Beranda · Temuan · Lainnya`) across both Mobile (`390px`) and Desktop (`1440px`):

| Progressive Stage | Figma Section | Mobile Frames | Desktop Frames | Next.js Routes | Status |
| :--- | :--- | :--- | :--- | :--- | :---: |
| **Stage 1: Foundation + Section A** | `A · Masuk & setup kandang` (`32:266` / `41:522`) | `A1–A5` | `GA1–GA5` | `/masuk`, `/daftar`, `/setup/kandang`, `/setup/zona`, `/setup/alat` | **DONE (Humanized)** |
| **Stage 2: Section B** | `B · Beranda` (`34:172` / `42:468`) | `B1–B5` | `GB1–GB5` | `/` (Beranda, Empty B2, Sync B3 + Sanitasi 3-Langkah B4), `/tren` (Tren THI, NH3 & Open-Meteo B5) | **DONE (Humanized)** |
| **Stage 3: Section C** | `C · Temuan` (`35:257` / `43:616`) | `C1–C3` | `GC1–GC3` | `/temuan` (List + Detail + Filter Zona + Kirim WA Dokter Hewan) | **DONE (Humanized)** |
| **Stage 4: Section D** | `D · Lainnya` (`37:340` / `45:832`) | `D1–D8` | `GD1–GD8` | `/lainnya` (`?buka=kandang\|laporan\|kamus\|akun`) | **DONE (Humanized)** |
| **Stage 5: Section F** | `F · State sistem` (`35:473` / `43:1124`) | `F1–F3` | `GF1–GF3` | Offline banner (`F1`), Sync interrupted (`F2`), Push Notification (`F3`) | **DONE (Humanized)** |
| **Stage 6A: Attention & Focus Motion** | `ui-ux-pro-max` Attention & Focus Retention | All mobile frames | All desktop frames | Priority radar pulse beacon, staggered card entrance, self-drawing telemetry curve, interactive humidity pills, breathing detection box, & acoustic listening ripple | **DONE** |
| **Stage 6B: Dark Mode & Opening Reveal** | `biobot.farm 2.0` Dark Forest (`753:6595`, `1603:43882`) + `ui-ux-pro-max` Loading | All mobile frames | All desktop frames | `data-theme="dark"` toggle (`AppShell` + `Lainnya`), first-open `650ms` brand reveal & `src/app/loading.tsx` shimmer | **DONE** |

---

## 2. Figma GSM Source Map (`0:1`)

| Scope / Artifact | Node ID | Description |
| :--- | :--- | :--- |
| **Brand Identity** | `5:48` | Logo anatomy (3 jengger/audio bars + sekam floor), color swatches, typography |
| **Design Tokens** | `6:9` | 4px spacing scale, radius hierarchy (`6/10/16/999px`), Elevation (`Raised`, `Overlay`) |
| **UI Components** | `8:9` | Button (`8:117`), Badge (`8:130`), StatusBadge (`8:169`), Input (`8:194`), KartuZona (`9:150`), KartuTemuan (`9:155`), Tabs (`9:237`), Alert (`9:276`), BottomNav (`9:294`), KartuTren (`9:332`) |
| **Mobile / Desktop Frames** | `6:86` / `6:96` | Mobile `390×844` (`16px` margin) · Desktop `1440×1024` (`80px` margin) |
| **Icons & Illustrations** | `7:9` / `10:138` | `lucide-react` icons + 5px stroke screen-print illustrations (`#DCEADF` offset `+9,+8`) |

---

## 3. Refined Design System Tokens (`ui-ux-pro-max` Harmonized)

Synced with [`src/app/globals.css`](./src/app/globals.css) and [`design-system/MASTER.md`](./design-system/MASTER.md):

| Category | Tokens | Values & Usage |
| :--- | :--- | :--- |
| **Surfaces** | `--bg-page`, `--bg-canvas`, `--bg-surface`, `--bg-telemetry-dark` | `#F4F6F3` / `#F5F7F4` warm daylight canvas, `#FFFFFF` cards, `#16211B` dark telemetry card |
| **Brand & Sekam** | `--bg-brand`, `--bg-brand-hover`, `--bg-brand-subtle`, `--accent-sekam` | `#1D4A36` Hijau Kandang, `#12301F` hover/hero, `#DCEADF` subtle sage, `#B8894F` Sekam |
| **Borders & Focus** | `--border-subtle`, `--border-default`, `.focus-ring-brand`, `.focus-ring-on-dark` | `#E3E8E1` card border, `#D3D9D2` control border, `2px` `#1D4A36` (light) / `#FFFFFF` (dark) focus outline |
| **Radii & Shadows** | `--radius-sm`..`--radius-2xl`, `.elevation-card`, `.elevation-hero` | `6px` inputs, `10px` buttons, `24px` comfort cards, `28px` hero/section cards, calm ambient shadows |

---

## 4. Core Guardrails (Aligned with `PROJECT_CONCEPT_BROVER.md`)

1. **Touch Target:** Minimum `44px` height on all mobile interactive controls.
2. **Status Triad (`Aman`, `Waspada`, `Bahaya`) + Official Strain Matrix (`Cobb 500` / `Ross 308`):** Always paired with icon + text label (never color alone). Uses official age-standard temperature/RH targets (`Terlalu Dingin / Sesuai Standar Umur / Terlalu Panas`) — **no arbitrary 0–100 health score**.
3. **Screening, Not Diagnosis:** Always phrase findings as *"Kandidat …"* (*Human-in-the-Loop*, validated with **Dr. drh. Atin Supiyani, M.Si.**), never prescribe antibiotic dosages, and never claim the rover itself is a biosecurity tool.
4. **Qualitative Ammonia (`DFRobot SEN0567`) & 15s Audio (`3×5s` Voting):** Display NH₃ trend direction (*Stabil / Cenderung naik*), never uncalibrated `ppm`; audio uses 15-second *Stop-Mute-Sample* (`3×5s` voting).
5. **Operational Honesty:** Current PoC rover is driven via browser over wireless local Wi-Fi (`≤0.1 m/s`, `500 ms` Dead-Man's Switch); full scheduled route automation is marked as *Future Work*.
