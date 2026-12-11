# GIA Micro Lab — Super Typer Adventure

A classroom typing adventure built with Three.js and Supabase for elementary students, deployable to any static web host (GitHub Pages, Cloudflare Pages, Netlify, Vercel, or a school intranet).

---

## Features

- **Customizable Student House**:
  - **Living Room**: Sunlit cottage with a fireplace, GIA crest carpet (8 colors), **🪞 Magic Mirror** (mix-and-match unlocked character heads & body outfits), **🔨 Decorate** click-to-place furniture mode (20+ items), and 4-tier house expansion (`4 → 8 → 12 → 16` furniture spots).
  - **Outdoor Garden**: **🛒 Market** cart for spending earned stars, **🎣 Fishing Pond**, and a raised 3×3 **🌱 Farm Plot**.
  - **Portal Sanctum**: One Grand Master Portal to select from 9 themed adventure worlds, flanked by 9 collectible Wall Trophy Plaques that enlarge when approached.
- **9 Adventure Worlds & Friendly Challengers**:
  - 6 typing gates per world with rumbling gate drops, secret gems, and an end-of-world **Friendly Challenger** drop-in cutscene + bottom-docked typing battle (with gentle soft-reset on mistakes and wall plaque rewards).
- **Adaptive Fishing & Mystery Seed Farming**:
  - **Fishing Pond** (10 casts/day, no timer): Generates words targeting each student's most-missed keys, with Careful Streak bonuses, 4 rarity tiers (Common, Uncommon, Rare, and 👑 Legendary locked at 2.5%), and a clickable 24-species **Fish Book**.
  - **Mystery Seed Garden** (15 actions/day, no timer): 3-step gacha growth (`Plant → Water → Harvest`) with a compact bottom typing box so the garden stays visible, live rarity sparkle particles (silver / gold / holographic rainbow), and a clickable 18-crop **Plant Book**.
- **Seasonal Events**:
  - Controlled via `ACTIVE_SEASONAL_EVENT` in `worlds.js` (currently `'christmas'` for **Winter Wonderland**: snowy garden, falling snowflakes, twinkling lights, snowman, and a one-time **Giant Santa** surprise challenge next to the fireplace that awards the exclusive 🎄 Christmas Tree decoration and 🎅 Santa Suit body).
- **Shared-Computer Ready & Cloud Sync**:
  - Students pick their classroom and enter their name (no password required), with a **Sign Out** button for shared computers. All progress, inventory, house layout, books, trophies, and event completions persist to Supabase (`student_scores.progress`).

---

## Project Files

- `index.html` — Student game UI, modals, typing engine, minigames, and Supabase sync.
- `scene3d.js` — Interactive world renderer, character & furniture builders, animations, particles, and seasonal house decor.
- `worlds.js` — World maps, typing sentences, economy, furniture/cosmetic catalogs, Fish & Plant catalogs, Challengers, and seasonal event config.
- `teacher.html` — Protected Teacher Dashboard (live classroom leaderboard, Level/WPM/Accuracy tracking, Pause/Resume class, room creation & deletion, and username blocking).
- `schema.sql` — Postgres tables (`classroom_state`, `student_scores`, `blocked_usernames`), RLS policies, Realtime setup, and student RPC functions.
- `supabase-config.js` — Supabase Project URL and public `anon` key.
- `logo.png` & `logo-data.js` — School crest logo (and embedded data URI for local `file://` carpet rendering).
- `fish/` — 24 Bright Nature Field-Guide fish illustrations (`384×384` `.jpg`).
- `plants/` — 18 Bright Nature Field-Guide plant illustrations (`384×384` `.jpg`).
- `archive/` — Previous archived builds (`2D-supabase/`, `OFFLINE/`, `3D-v1/`).

---

## Supabase & Deployment Setup

### 1. Run the SQL Schema
1. Open **Supabase Dashboard → SQL Editor → New Query**.
2. Paste the contents of `schema.sql` and click **Run**.

### 2. Configure Teacher Authentication
Teachers can self-register on `teacher.html` using any `@giamicro.com` email address and the shared **Teacher Sign-Up Code** (`giatyping`, configurable in `teacher.html`):
1. In **Supabase Dashboard → Authentication → Providers → Email**, disable **Confirm email** if you do not have an SMTP provider configured (so teachers log in immediately after signing up).
2. *Students do not need accounts.* Only authenticated `@giamicro.com` teachers can manage classrooms, pause the class, block usernames, or reset students.

### 3. Add Your Project Keys
1. Open **Supabase Dashboard → Project Settings → API**.
2. Paste your **Project URL** and **anon / public key** into `supabase-config.js`.

### 4. Deploy
Deploy the root directory (`index.html`, `teacher.html`, `scene3d.js`, `worlds.js`, `logo-data.js`, `logo.png`, `supabase-config.js`, `fish/`, and `plants/`) to GitHub Pages or any static host:
- **Student Game**: `https://your-site/index.html` (or `https://your-site/?room=2B` to pre-select a classroom)
- **Teacher Dashboard**: `https://your-site/teacher.html`

---

## Toggling Seasonal Events

Open `worlds.js` and update `ACTIVE_SEASONAL_EVENT`:
```js
const ACTIVE_SEASONAL_EVENT = 'christmas'; // Set to null for the standard house
```

## Debug Shortcut
While exploring in the student view, press `Shift + 4` (`$`) to grant `+5,000` spendable test stars (does not affect XP Level or Teacher Dashboard stats).
