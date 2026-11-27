# Guide: GitHub and Supabase

You said you are creating a GitHub account and a Supabase account. This file
explains exactly what to do with each — including an honest note about where
Supabase fits in this project (short answer: it is optional, and here is why).

---

## Part 1 — GitHub: put this project in a repo

The project already has a **git repository initialised with an initial
commit** (branch `main`), and a `.gitignore` that keeps out `node_modules/`,
`.env`, `server/data/*.db` and `client/dist/`. There is also a clean
`lecture-timetable-board.zip` in the workspace (no secrets, no database) if
you prefer to work on your own laptop.

### Step-by-step (after creating your GitHub account)

1. On github.com, click **New repository**. Name it `lecture-timetable-board`,
   keep it **Private** (or Public — your choice), and do NOT tick "Add a
   README" (the project already has one). Create the empty repo.
2. GitHub shows you the repo URL, e.g.
   `https://github.com/<your-username>/lecture-timetable-board.git`

**Option A — from your laptop (recommended):**
download `lecture-timetable-board.zip` from the workspace, unzip it, then:

```bash
cd lecture-timetable-board
git config user.name "Your Name"          # your real name
git config user.email "you@example.com"   # your real email
git commit --amend --reset-author         # puts your identity on the commit
git remote add origin https://github.com/<your-username>/lecture-timetable-board.git
git branch -M main
git push -u origin main                   # it will ask you to log in
```

**Option B — GitHub Desktop app (no terminal):**
install GitHub Desktop, File → Add Local Repository → choose the unzipped
folder → Publish repository.

**Option C — pure web upload (last resort):**
on the new-repo page use the "uploading an existing file" link and drag the
files in. This works but makes future updates clumsy; Option A is better.

### Safe-to-push checklist (already verified)

- `server/.env` is NOT in the repo (only the fake-value `.env.example`).
- The SQLite database and `client/dist` are NOT in the repo.
- If you ever accidentally push a real secret, revoke/rotate it immediately
  (new JWT_SECRET, new Gmail app password) — deleting the file from a later
  commit is not enough, history keeps it.

### Why connect GitHub at all

Most free hosting services (Render, Railway, Fly.io, Vercel for the frontend,
etc.) deploy straight from a GitHub repo: they watch for pushes, run the build
command, and restart the app. See README §9 for the exact build/start
commands and the environment variables to set on the host.

---

## Part 2 — Supabase: what it is and whether you need it

**Honest answer for this project: you do not need Supabase to run it.**

Reasons:

1. The app stores data in a **local SQLite file** (`server/data/timetable.db`)
   that is created automatically at startup. There is no external database to
   connect to — that was a deliberate project decision (simple to install,
   demo and explain).
2. Supabase provides **hosted PostgreSQL**, authentication and file storage —
   but it does **not** host an Express/Node web service. It cannot run this
   server or serve the built React app. Hosting still happens on a Node web
   host; Supabase would only ever replace the database layer.

### So what do you do with the Supabase account?

**Path A (recommended, matches the spec): leave Supabase aside.** Host the
whole app (site + API + SQLite) on one free web service with a persistent
disk if possible. Create your demo accounts shortly before the defense.
Record Supabase under "future work".

**Path B (only if your supervisor insists on Supabase): swap SQLite for
PostgreSQL.** This is a real code change, not a config change:

1. Create a project on supabase.com and copy the connection string
   (Project Settings → Database → Connection string, session pooler).
2. Open the Supabase SQL editor and create the same five tables. They are the
   ones in `server/src/config/db.js`, with these dialect changes:
   `INTEGER PRIMARY KEY AUTOINCREMENT` becomes `BIGINT GENERATED ALWAYS AS
   IDENTITY PRIMARY KEY`, and `strftime('%Y-%m-%dT%H:%M:%SZ','now')` becomes
   `to_char(now() AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"')`.
3. In `server/package.json` replace `better-sqlite3` with `pg`, and add
   `DATABASE_URL` to `.env` / `.env.example` / the host's env vars.
4. Rewrite `server/src/config/db.js` to export a Postgres query helper, and
   change every SQL call in the routes/services from
   `db.prepare('... ? ...').run/get/all(...)` to
   `await db.query('... $1, $2 ...', [values])` (numbered placeholders).
5. Re-run the manual test checklist (README §8) against Postgres.

Estimate: an evening of work plus retesting. It adds a network dependency
(and one more thing that can fail during your defense), which is why the spec
chose SQLite. Do it **after** the simple version is safely working.

---

## Part 3 — What to paste back here when your accounts are ready

- Your **repo URL** (e.g. `https://github.com/username/lecture-timetable-board.git`)
  — I can wire it into the local git repo as `origin` so the history is ready
  to push.
- Which hosting service you picked — I can tailor the deployment checklist and
  the exact environment-variable list for that host.

Never paste passwords, tokens or your Gmail app password into the chat.
