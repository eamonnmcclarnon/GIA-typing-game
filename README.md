# GIA Micro Lab — Super Typer Adventure

A full-screen classroom typing adventure built with Three.js and Supabase for elementary students, deployable to any static web host (GitHub Pages, Cloudflare Pages, Netlify, Vercel, or a school intranet).

---

## Features

- **Full-Screen Student House & Customization**:
  - **Living Room**: Sunlit cottage with a fireplace, GIA crest carpet (9 colors), **🪞 Magic Mirror** (mix-and-match unlocked character heads, outfits, and companion pets), **🔨 Decorate** click-to-place & **🔄 90° furniture turning** (25+ items), and 4-tier house expansion (`4 → 8 → 12 → 16` furniture spots).
  - **Fish & Plant Display Showcases**: Two living room display pedestals (an open-top transparent Fish Tank and a ceramic Plant Stand) to showcase 1 caught fish and 1 harvested plant at a time with Rare Gold and Legendary Hologram Rainbow sparkles.
  - **Companion Pets**: 6 prestige pets purchasable in the Market Shop that passively follow your character everywhere.
  - **Front Door Neighbor Visits**: Walk out your **🚪 Front Door** to tour classmates' houses in your classroom (viewing their decorated rooms, rotated furniture, carpet, trophies, displays, garden, and waving Host Avatar + Pet!).
  - **Outdoor Garden**: **🛒 Market** cart, **🎣 Fishing Pond** with clickable swimming fish shadows, and a raised 3×3 **🌱 Farm Plot** with direct click-to-farm soil spots.
  - **Portal Sanctum**: Grand Master Portal to select from 9 themed adventure worlds, flanked by 9 collectible Wall Trophy Plaques that enlarge when approached.
- **9 Adventure Worlds & Friendly Challengers**:
  - 6 typing gates per world with rumbling gate drops, secret gems, compact floating typing bar + keyboard, and an end-of-world **Friendly Challenger** drop-in cutscene + typing battle (with gentle soft-reset on mistakes and wall plaque rewards).
- **Direct-Interaction Fishing & Mystery Seed Farming**:
  - **Fishing Pond** (10 casts/day, no timer): Focuses camera on the pond; click any swimming fish shadow to cast a bobber & line and type words targeting your most-missed keys. Features Careful Streak bonuses, 4 rarity tiers (Common, Uncommon, Rare, and 👑 Legendary locked at 2.5%), floating Catch Reveal card, and a clickable 26-species **Fish Book**.
  - **Mystery Seed Garden** (15 actions/day, no timer): Focuses camera on the 3×3 farm plot; click any glowing soil spot directly (`🟢 Plant → 🔵 Water → 🟡 Harvest`) with live rarity sparkle particles (silver / gold / holographic rainbow), floating Harvest Reveal card, and a clickable 20-crop **Plant Book**.
- **Seasonal Events**:
  - Controlled via `ACTIVE_SEASONAL_EVENT` in `worlds.js` (currently `'christmas'` for **Winter Wonderland**: snowy garden, falling snowflakes, twinkling lights, snowman, holiday items, and a one-time **Giant Santa** surprise challenge next to the fireplace awarding the exclusive 🎄 Christmas Tree decoration and 🎅 Santa Suit body).
- **Teacher-Managed Rosters & 3-Emoji Picture Passwords**:
  - Only `@giamicro.com` teachers can create classrooms and add students to each room's roster (single or bulk paste), rename students, move accounts between classrooms, or reset forgotten passwords.
  - Students select their classroom (default: `Grade 2`), tap their name on the Class Roster, and create/enter a **3-Emoji Secret Code** to unlock their house. All progress, inventory, house layout & rotations, pets, displays, books, trophies, and event completions sync to Supabase (`student_scores.progress`).

---

## Project Files

- `index.html` — Full-screen student game UI, pop-out menus, roster & 3-emoji login, typing engine, minigames, neighbor visits, and Supabase sync.
- `scene3d.js` — Interactive world renderer, shared character & host avatar builders, pets, furniture & rotation, swimming fish shadows, live farm plots, display showcases, particles, and seasonal decor.
- `worlds.js` — World maps, typing sentences, economy, furniture/cosmetic/pet catalogs, Fish (26) & Plant (20) catalogs, Challengers, and seasonal event config.
- `teacher.html` — Protected Teacher Dashboard (live classroom leaderboard, Class Roster add/bulk-add/rename/move/remove, 1-click emoji password reset, Pause/Resume class, and room creation & deletion).
- `schema.sql` — Postgres tables (`classroom_state`, `classroom_roster`, `student_scores`), RLS policies, Realtime setup, and privacy-safe student/neighbor RPC functions.
- `supabase-config.js` — Supabase Project URL, public `anon` key, and `defaultRoom` (`'Grade 2'`).
- `logo.png` & `logo-data.js` — School crest logo (and embedded data URI for local `file://` carpet rendering).
- `display-art-data.js` — Embedded transparent cutout sprites (`192×192` data URIs) for all 46 fish & plants in the House Display stands.
- `fish/` — 26 Bright Nature Field-Guide fish illustrations (`384×384` `.jpg`) + transparent `cutouts/` (`.png`).
- `plants/` — 20 Bright Nature Field-Guide plant illustrations (`384×384` `.jpg`) + transparent `cutouts/` (`.png`).
- `archive/` — Previous archived builds (`2D-supabase/`, `OFFLINE/`, `3D-v1/`).

---

## Supabase & Deployment Setup

### 1. Run the SQL Schema
1. Open **Supabase Dashboard → SQL Editor → New Query**.
2. Paste the contents of `schema.sql` and click **Run**.
   *(Automatically migrates any existing active students into `classroom_roster`, seeds `Grade 2`, and removes empty legacy `All` / `class1` rooms.)*

### 2. Configure Teacher Authentication & Rosters
Teachers can self-register on `teacher.html` using any `@giamicro.com` email address and the shared **Teacher Sign-Up Code** (`giatyping`, configurable in `teacher.html`):
1. In **Supabase Dashboard → Authentication → Providers → Email**, disable **Confirm email** if you do not have an SMTP provider configured (so teachers log in immediately after signing up).
2. *Students do not need email accounts.* Add student names to each classroom's **📋 Class Roster** in `teacher.html` (individually or via **📥 Bulk Add**), and students will pick their name and create their 3-emoji secret code on first sign-in.

### 3. Add Your Project Keys
1. Open **Supabase Dashboard → Project Settings → API**.
2. Paste your **Project URL** and **anon / public key** into `supabase-config.js`.

### 4. Deploy
Deploy the root directory (`index.html`, `teacher.html`, `scene3d.js`, `worlds.js`, `logo-data.js`, `display-art-data.js`, `logo.png`, `supabase-config.js`, `fish/`, and `plants/`) to GitHub Pages or any static host:
- **Student Game**: `https://your-site/index.html` (or `https://your-site/?room=Grade%202` to pre-select a classroom)
- **Teacher Dashboard**: `https://your-site/teacher.html`

---

## Toggling Seasonal Events

Open `worlds.js` and update `ACTIVE_SEASONAL_EVENT`:
```js
const ACTIVE_SEASONAL_EVENT = 'christmas'; // Set to null for the standard house
```

---

## License

Copyright © 2026 GIA Micro Lab. **All Rights Reserved.** See [LICENSE](./LICENSE) for details.
