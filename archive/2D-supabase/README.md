# GIA Micro Lab — Super Typer Adventure Deployment Guide

This folder contains everything needed to run **GIA Micro Lab — Super Typer Adventure (v0.5)** on your school's **Supabase** backend and any static web host (Cloudflare Pages, Vercel, Netlify, GitHub Pages, or your school intranet web server).

## Files
* `schema.sql` — Postgres tables (`classroom_state`, `student_scores`), Row Level Security (RLS) policies, Realtime setup, and secure student RPC functions.
* `supabase-config.js` — Single config file where you paste your Supabase URL and public `anon` key.
* `index.html` — Student game (no login required; uses first name + room code).
* `teacher.html` — Protected Teacher Dashboard (requires Supabase Auth sign-in).
* `logo.png` — School crest logo & favicon.

---

## Setup Steps (5 Minutes)

### 1. Run the SQL Schema
1. Open your **Supabase Dashboard → SQL Editor → New Query**.
2. Copy and paste the contents of `schema.sql` and click **Run**.

### 2. Create a Teacher Account
1. Go to **Supabase Dashboard → Authentication → Users → Add User**.
2. Create an email & password for yourself (and any other teachers who will use the dashboard).
   * *Students do NOT need accounts.* Only logged-in teachers can view all scores, pause the class, or reset students.

### 3. Add Your Project Keys
1. Go to **Supabase Dashboard → Project Settings → API**.
2. Open `supabase-config.js` and replace:
   * `url` with your **Project URL** (`https://xxxx.supabase.co`)
   * `anonKey` with your **anon / public key**

### 4. Deploy the `supabase/` Folder
Upload/deploy the contents of this `supabase/` folder (`index.html`, `teacher.html`, `supabase-config.js`, `logo.png`) to your school's static web host:
* **Teacher Dashboard**: `https://your-site/teacher.html`
* **Student Game**: `https://your-site/index.html` (or `https://your-site/?room=2B` to give each class its own separate leaderboard!)
