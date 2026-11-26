# BROVER — Master Design System (`ui-ux-pro-max` + Figma GSM)

> **Product Type:** Agritech Smart Poultry Inspection & Microclimate Dashboard PWA
> **Primary Users:** On-site broiler barn workers (*ABK / Anak Buah Kandang*), smallholder farmers, and farm owners (with 1-click WhatsApp/PDF escalation to Veterinarians).
> **Stack:** Next.js 15 App Router + TypeScript + Tailwind CSS v4.

---

## 1. Visual Direction & Philosophy
- **Calm, Breathable Barn Utility:** Blends the BROVER Graphic Standard Manual (`Hijau Kandang` + `Sekam`) with the warm editorial clarity of **Greener Pastures**, the soft atmospheric weather & pill bar charts of **Fairm**, and the circular-badge sensor cards & dark forest telemetry curves of **biobot.farm 2.0**.
- **Zero Technical Clutter on Primary Screens:** No hardware chip numbers (`SHT31`, `SEN0567`), no ML confidence percentages, no arbitrary `0–100` health scores, and no chicken strain selectors on primary operational screens.

---

## 2. Color Tokens (`src/app/globals.css`)

| Token | Hex | Role |
| :--- | :---: | :--- |
| `--bg-page` / `--bg-canvas` | `#F4F6F3` / `#F5F7F4` | Warm daylight barn canvas |
| `--bg-surface` | `#FFFFFF` | Primary card & sheet surface |
| `--bg-telemetry-dark` | `#16211B` | Dark forest sensor curve card (`biobot.farm` style) |
| `--bg-brand` / `--bg-brand-hover` | `#1D4A36` / `#12301F` | Primary Hijau Kandang brand action & hero gradient anchor |
| `--bg-brand-subtle` | `#DCEADF` | Soft sage pill & silkscreen offset fill |
| `--bg-accent-subtle` / `--accent-sekam` | `#F3E9DB` / `#B8894F` | Warm rice-husk (`Sekam`) accent & litter floor |
| `--text-primary` / `--text-secondary` | `#18221D` / `#5E6B63` | High-contrast body text (`>12:1` / `>5.2:1` on white) |
| `--border-subtle` / `--border-default` | `#E3E8E1` / `#D3D9D2` | Soft card hairline & control border |
| `--status-aman-bg` / `--status-aman-fg` | `#E1F1E6` / `#1F5A37` | Safe status badge (always paired with `CircleCheck` + text) |
| `--status-waspada-bg` / `--status-waspada-fg` | `#FBF0D6` / `#7A5304` | Caution status badge (always paired with `TriangleAlert` + text) |
| `--status-bahaya-bg` / `--status-bahaya-fg` | `#F8E1DE` / `#8A2019` | Urgent status badge (always paired with `OctagonAlert` + text) |

---

## 3. Typography Pairing
- **Display & Headings (`--font-display`):** `Plus Jakarta Sans` (`700 Bold` / `800 ExtraBold`, tight tracking `-0.3px` to `-0.8px`).
- **Body & Telemetry Numerals (`--font-body`):** `Atkinson Hyperlegible Next` (`400 Regular`, `500 Medium`, `600 SemiBold`, `700 Bold`) for maximum legibility in bright or dusty barn environments.

---

## 4. Spacing, Radii & Elevation
- **Base Grid:** `4px` (`gap-3` `12px`, `gap-4` `16px`, `gap-6` `24px`, `gap-7` `28px`).
- **Container Width:** Focused `max-w-[1180px]` desktop container with `px-4 lg:px-8 xl:px-12`.
- **Radius Hierarchy:**
  - `--radius-sm` (`6px`): Form inputs & checkboxes
  - `--radius-md` (`10px`): Standard buttons & segmented tabs
  - `--radius-lg` (`16px`): Inner summary blocks
  - `--radius-xl` (`24px`): Compact metric cards (`biobot.farm` circular-icon cards)
  - `--radius-2xl` (`28px`): Primary editorial/hero cards & modals
  - `--radius-full` (`999px`): Navigation pills, status badges, and floating header
- **Elevations:**
  - `.elevation-raised`: Subtle control shadow
  - `.elevation-card`: Soft ambient card lift (`0 10px 30px -14px rgba(24,34,29,0.06)`)
  - `.elevation-hero`: Deep forest hero shadow (`0 18px 38px -16px rgba(22,58,42,0.38)`)
  - `.elevation-overlay`: Dropdowns & sheets

---

## 5. Interaction & Accessibility Rules (`ui-ux-pro-max`)
1. **44×44px Minimum Touch Target:** Every mobile button, chip, zone tile, and top/bottom bar control uses at least `h-11` (`44px`) or `size-11`.
2. **Stable Hover & Active States:** Use `transition-colors duration-200` (never layout-shifting `hover:scale-*` transforms).
3. **Visible Focus Rings:** `.focus-ring-brand` (`2px solid #1D4A36`, `outline-offset: 3px`) on light surfaces and `.focus-ring-on-dark` (`2px solid #FFFFFF`) on dark forest surfaces.
4. **No Emoji Icons:** 100% consistent `lucide-react` SVGs + custom 5px-stroke silkscreen SVG illustrations.

---

## 6. Stage 6 Plan — Attention & Focus Motion + Dark Mode + Opening Loading Reveal

### A. Attention-Guiding & Focus-Retention Motion (Implemented in `globals.css` & Active Routes)
Designed to **capture attention in `< 0.5s` and keep the operator focused longer** without visual fatigue (`GPU-accelerated`, `180–560ms ease-out`, max 1–2 focal animations per screen, auto-disabled under `prefers-reduced-motion: reduce`):
1. **Priority Radar Pulse Beacons (`.animate-pulse-ring`):** Soft breathing pulse ring ONLY on the #1 urgent priority indicator (`Prioritas Pagi Ini` dot and `Bahaya` zone tiles like `Zona B` on `Beranda`), leaving safe (`Aman`) zones quiet.
2. **Staggered Section Entry & Detail Settle (`.animate-enter`, `.animate-enter-delay-1/2`, `.animate-modal`):** Gentle `240ms cubic-bezier(0.22, 1, 0.36, 1)` upward fade when loading sections or switching selected Zone tiles (`A–H`), Finding cards (`/temuan`), and Kamus topics (`/lainnya`) so the eye immediately registers the change.
3. **Self-Drawing Telemetry Curve & Interactive Humidity Pills (`.animate-draw-curve` in `/tren`):** `560ms` SVG curve draw animation on range switch paired with tappable/hoverable `Fairm` pill bars that highlight each time slot's reading.
4. **Breathing Detection Focus Box & Acoustic Listening Ripple (`.animate-focus-box` in `/temuan` & `RoverControlSheet.tsx`):** Breathing dashed bounding box on flagged droppings/birds and concentric emerald sound-wave rings during the 15-second silent breathing check.

### B. Dark Mode Palette (`[data-theme="dark"]` — Inspired by `biobot.farm 2.0` Nodes `753:6595` & `1603:43882`)
Designed for **night/early-dawn barn inspections (`21.00–05.30`)** so phone screen glare does not startle resting broiler chickens or strain the operator's eyes:

| Semantic Token | Light Mode (Daylight Barn) | Dark Mode (Night Barn `[data-theme="dark"]`) | Contrast Target |
| :--- | :---: | :---: | :--- |
| `--bg-page` / `--bg-canvas` | `#F4F6F3` / `#F5F7F4` | `#0E1712` / `#111B15` (Deep Forest Night) | Base canvas |
| `--bg-surface` | `#FFFFFF` | `#17241D` (Elevated Forest Card) | Card surface |
| `--bg-subtle` / `--bg-strong` | `#E7EBE6` / `#D3D9D2` | `#1F3027` / `#2B4035` | Muted pill & control fill |
| `--bg-brand` / `--bg-brand-hover` | `#1D4A36` / `#12301F` | `#3B7A57` / `#4E8A68` | Primary interactive brand fill |
| `--text-primary` | `#18221D` | `#EEF5EF` | `> 12.5:1` on `#17241D` |
| `--text-secondary` | `#5E6B63` | `#B2C5B8` | `> 6.2:1` on `#17241D` |
| `--text-brand` | `#1D4A36` | `#6EE7B7` | `> 7.5:1` on `#17241D` |
| `--border-subtle` / `--border-default` | `#E3E8E1` / `#D3D9D2` | `#26382E` / `#31473B` | Visible dark hairline (`ui-ux-pro-max` rule) |
| `--status-aman-bg` / `--status-aman-fg` | `#E1F1E6` / `#1F5A37` | `#163826` / `#86EFAC` | `> 7.0:1` |
| `--status-waspada-bg` / `--status-waspada-fg` | `#FBF0D6` / `#7A5304` | `#3B2A07` / `#FDE68A` | `> 7.4:1` |
| `--status-bahaya-bg` / `--status-bahaya-fg` | `#F8E1DE` / `#8A2019` | `#3F1614` / `#FCA5A5` | `> 7.1:1` |

- **Toggle Placement:**
  1. Quick `44×44px` Sun/Moon icon button (`aria-label="Ganti mode terang atau malam"`) in `AppShell.tsx` (both mobile top bar and desktop floating pill header).
  2. Named row in `/lainnya?buka=akun` (*"Mode Malam Kandang — Redupkan layar saat cek kandang malam hari"*).
  3. Persisted in `store.tsx` (`theme: "light" | "dark"`) and synced to `document.documentElement.dataset.theme`.

### C. Opening Website Reveal & Route Loading Effect (`ui-ux-pro-max` Compliant)
1. **First-Open Brand & Telemetry Handshake (`~650ms`, Once per Session):**
   - When opening the web app (or while `store.tsx` hydrates), a calm deep-forest (`#12301F`) splash overlay displays the **BROVER** logo mark with its 3 animated *jengger*/audio bars pulsing gently + *"Menyiapkan data kandang…"* and a smooth progress sweep, then cross-fades out (`240ms ease-out`) into the staggered dashboard cards.
   - Stored in `sessionStorage` (`brover_intro_seen`) so internal page navigation stays instant and never annoys the worker.
2. **Route & Hydration Skeleton Shimmer (`src/app/loading.tsx`):**
   - A warm `Fairm`/`biobot.farm` bento skeleton (`animate-pulse` with `--bg-subtle` rounded-2xl blocks) for instant feedback during Next.js route streaming.

