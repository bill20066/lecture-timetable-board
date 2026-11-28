# Lecture Timetable and Change Alert Board

A simple web system where a course rep posts the lecture timetable and any
change. Students follow their courses and get an email when something changes.
It replaces crowded WhatsApp groups where lecture changes get lost.

Built as an IT (SIWES) / final-year project: one student, simple to explain,
daily-useful. This document covers setup, running, testing, deployment and the
project demo.

---

## 1. Overview

- A **course rep** registers with a rep invite code, adds courses, posts the
  weekly timetable, and edits or removes classes.
- Every change automatically creates an announcement and emails **only the
  students following that course** (BCC, batches of 50).
- A **student** registers normally, follows courses, and reads the timetable
  and announcements. Students cannot change anything (the server enforces it).
- One language (JavaScript), one database file (SQLite), one server address
  in production. No database server to install, free to host.

### v2 extensions (added after the original build, on request)

The original spec said "no push notifications" and only lecture changes.
These were added as documented extensions:

- **Web push notifications.** Students tap "🔔 Enable lecture alerts" once;
  every later alert pops up on the phone's lock screen with sound/vibration,
  even with the app closed (service worker + VAPID keys + `web-push`).
  No app can force through Do Not Disturb — iOS also needs "Add to Home
  Screen" first (the button explains this to the student).
- **Academic events.** Reps can post tests, assignment/project deadlines and
  exams with a date (and optional time) — stored in an `events` table and
  emailed + pushed to followers. Shown on the Announcements page.
- **Assistant class rep codes.** A rep mints invite codes in the dashboard
  and shares them with assistants; registering with one grants rep rights.
  Codes can be revoked. The environment `REP_INVITE_CODE` still bootstraps
  the first rep.
- **Admin panel** (`/admin`, admins only). Records of everyone registered —
  department, level, gender — with totals and filters. New users choose
  department, level and gender at registration. Admins register with the
  `ADMIN_INVITE_CODE`.
- **Registration profile fields:** department, level (100–500), gender.
- **Department course catalog with auto-enrollment.** Courses can belong to
  a department (e.g. Computer Science). A student who registers with that
  department and level automatically follows all its catalog courses of
  their level (and can unfollow anything). Reps adding a course with a
  department and level extend the catalog. The seeded catalog now covers
  **11 departments / 480 courses**, imported once from official UNN faculty
  sites (majors only, no electives/GSP/ancillaries): Computer Science,
  Mathematics, Physics and Astronomy, History and International Studies,
  Music, Mass Communication, Economics, Psychology, Religious and Cultural
  Studies, Social Work, Management. Departments whose undergrad lists are
  not on public faculty sites are still empty until their list is pasted
  from the student portal and baked into `server/src/seed.js` (see the
  source comment above `CATALOG`). No live school-site scraping by design:
  registration must never depend on another website's uptime, and course
  lists change by session.
- **Department typeahead (v2.3).** Signup and add-course use a
  type-as-you-type search box fed by `GET /api/departments`, not a select
  dropdown. Suggestions show the faculty name; keyboard navigation
  (arrows/Enter/Esc) works; text that does not match an official department
  reverts on blur, so only listed departments can be submitted — and the
  server rejects anything non-canonical anyway (400).

## 2. Features by role

| Ability | Student | Rep | Admin |
|---|---|---|---|
| Register / log in / log out | Yes | Yes | Yes |
| View timetable, filter by course | Yes | Yes | Yes |
| Follow / unfollow courses | Yes | Yes | Yes |
| Read announcements, filter by course | Yes | Yes | Yes |
| Add courses | No | Yes | Yes |
| Add / edit / delete timetable entries | No | Yes | Yes |
| Post / delete announcements | No | Yes | Yes |
| Get email alerts for followed courses | Yes | Yes | Yes |

The `admin` role has the same rights as rep. It is assigned manually in the
database (`UPDATE users SET role='admin' WHERE email='...'`) — there is no
admin screen by design.

## 3. Tech stack and why

| Part | Choice | Why |
|---|---|---|
| Frontend | React 18 + Vite 5 | Fast dev server, simple build, easy to explain |
| Routing | react-router-dom 6 | Standard, simple pages |
| Styling | One plain CSS file (`client/src/styles.css`) | No framework to learn or justify |
| Backend | Node.js + Express 4 | One language across the project |
| Database | SQLite via better-sqlite3 | Single file, created automatically, no install |
| Auth | bcryptjs (cost 10) + jsonwebtoken | Standard, well-documented |
| Email | nodemailer + Gmail SMTP (app password, port 465) | Free, familiar, controlled by env variables |

Diagrams: see `docs/architecture.txt`, `docs/use-cases.txt`,
`docs/data-flow.txt`, `docs/erd.txt`.

## 4. Folder structure

```
lecture-timetable-board/
├── client/                     React app (Vite)
│   ├── index.html
│   ├── package.json
│   ├── vite.config.js          port 5173, proxies /api -> localhost:5000
│   └── src/
│       ├── main.jsx            entry point
│       ├── App.jsx             routes
│       ├── styles.css          the single stylesheet
│       ├── context/AuthContext.jsx
│       ├── services/api.js     all server calls in one place
│       ├── components/         Navbar, ProtectedRoute, Feedback
│       └── pages/              Login, Timetable, Announcements, Dashboard
├── server/                     Express API
│   ├── package.json            scripts: start, dev (node --watch), seed
│   ├── .env.example            fake values, copy to .env
│   └── src/
│       ├── server.js           loads dotenv first, checks JWT_SECRET, listens
│       ├── app.js              middleware, routes, serves client/dist
│       ├── seed.js             demo data (safe to run many times)
│       ├── config/db.js        SQLite + CREATE TABLE IF NOT EXISTS
│       ├── middleware/         auth.js (requireAuth, requireRole), errorHandler.js
│       ├── routes/             auth.js, courses.js, timetable.js, announcements.js
│       ├── services/           mailer.js, notify.js
│       └── utils/validate.js
├── docs/                       architecture, use cases, data flow, ERD (text)
├── .gitignore
└── README.md
```

Route files contain both the URL definitions and the logic (no separate
controllers) so the project stays easy to read and explain.

## 5. Setup and run locally

Requirements: Node.js (current LTS, tested on v20) and npm.

```bash
# 1. Backend
cd server
npm install
cp .env.example .env        # then edit .env (see table below)
npm run seed                # creates the database + demo data
npm run dev                 # API on http://localhost:5000

# 2. Frontend (second terminal)
cd client
npm install
npm run dev                 # open http://localhost:5173
```

The Vite dev server proxies `/api` to port 5000, so the browser talks to one
address and there are no CORS problems.

### Production-style single address

```bash
cd client && npm run build  # creates client/dist
cd ../server && npm start   # serves the site AND API on http://localhost:5000
```

Deep links like `/announcements` work: Express returns `index.html` for any
non-`/api` GET path (plain middleware, not a wildcard route string).

## 6. Environment variables (`server/.env`)

| Variable | Example | Meaning |
|---|---|---|
| `PORT` | `5000` | Server port |
| `JWT_SECRET` | long random string | **Required.** Server refuses to start without it |
| `JWT_EXPIRES_IN` | `7d` | Login token lifetime |
| `CLIENT_URL` | `http://localhost:5173` | Allowed CORS origin(s), comma separated. First one is the link used in emails |
| `DB_FILE` | `./data/timetable.db` | SQLite file location |
| `REP_INVITE_CODE` | `REP-DEMO-CHANGE-ME` | Enter this at registration to become a rep |
| `EMAIL_ENABLED` | `false` | Only `true` sends real email; otherwise logs `[EMAIL DISABLED] Would email N student(s): subject` |
| `EMAIL_HOST` | `smtp.gmail.com` | SMTP host |
| `EMAIL_PORT` | `465` | `secure=true` only when port is 465 |
| `EMAIL_USER` | `yourname@gmail.com` | Gmail address |
| `EMAIL_PASS` | `abcdefghijklmnop` | Gmail **app password** (not your normal password) |
| `EMAIL_FROM` | `Lecture Board <yourname@gmail.com>` | From header and BCC 'to' address |
| `ADMIN_INVITE_CODE` | `ADMIN-DEMO-CHANGE-ME` | Enter this at registration to become an admin (see the admin panel) |
| `VAPID_PUBLIC_KEY` | generated base64 string | Web push public key (`npx web-push generate-vapid-keys`) |
| `VAPID_PRIVATE_KEY` | generated base64 string | Web push private key — keep secret, must match the public key |
| `VAPID_SUBJECT` | `mailto:you@example.com` | Contact address sent with push subscriptions |

Never commit a real `.env`. `.gitignore` excludes it.

## 7. Seed accounts

`npm run seed` creates (safe to run many times):

| Account | Email | Password | Role |
|---|---|---|---|
| Demo rep | `rep@example.com` | `Password123` | rep |
| Demo student | `student@example.com` | `Password123` | student |

Also seeds 3 courses (`DEMO101`, `DEMO102`, `DEMO201` — `[PLACEHOLDER]`
titles), the student following `DEMO101` + `DEMO102`, and 3 timetable entries
(only when the timetable is empty). **Change the demo password before any
real use.**

## 8. Manual test checklist (with results)

The API tests below were **actually run against the running server with
curl** during the build. UI tests are listed for you to click through.

| # | Test | Expected | Result |
|---|---|---|---|
| 1 | Register student | 201, token returned | ✅ PASS (201 + token) |
| 2 | Register with 5-character password | 400 + message | ✅ PASS `Password must be at least 8 characters.` |
| 3 | Register same email twice | 409 | ✅ PASS `An account with this email already exists.` |
| 4 | Register with wrong rep code | 400 | ✅ PASS `The course rep code is not correct.` |
| 5 | Register with correct rep code | role becomes rep | ✅ PASS (role: rep) |
| 6 | Login with correct details | 200 token + user | ✅ PASS |
| 7 | Login with wrong password | 401 `Wrong email or password.` | ✅ PASS |
| 8 | Login with unknown email | same 401 message | ✅ PASS (identical message) |
| 9 | `/api/auth/me` with / without / with bad token | 200 / 401 / 401 | ✅ PASS |
| 10 | Malformed JSON body | 400 | ✅ PASS `Invalid JSON in request body.` |
| 11 | Courses list with `followed` flags | correct booleans | ✅ PASS |
| 12 | Student POSTs a course | 403 `You are not allowed to do this.` | ✅ PASS |
| 13 | Student POSTs announcement | 403 | ✅ PASS |
| 14 | POST announcement with no token | 401 `Please log in first.` | ✅ PASS |
| 15 | Bad course code formats (`csc`, `CS20A`, `C`, `201CS`) | 400 | ✅ PASS all four |
| 16 | Valid code `"csc 201"` normalised | uppercased, spaces removed | ✅ PASS (→ `CSC201`) |
| 17 | Duplicate course code | 409 | ✅ PASS |
| 18 | Follow / follow again / unfollow | idempotent, no errors | ✅ PASS |
| 19 | Follow unknown course id | 404 `Course not found.` | ✅ PASS |
| 20 | `GET /api/timetable` sorted Monday→Sunday, then time | correct order | ✅ PASS |
| 21 | `GET /api/timetable?course=DEMO101` (code filter) | only DEMO101 | ✅ PASS |
| 22 | `GET /api/timetable?course=1` (id filter) | only that course | ✅ PASS |
| 23 | `GET /api/timetable?mine=true` | only followed courses | ✅ PASS |
| 24 | Rep adds entry with end before start | 400 `End time must be after start time.` | ✅ PASS |
| 25 | Bad day / bad time format / unknown course | 400 / 400 / 404 | ✅ PASS |
| 26 | Rep adds valid entry | 201 + `New class added` announcement + log line | ✅ PASS |
| 27 | Student adds entry | 403 | ✅ PASS |
| 28 | Rep edits a venue | 200 + `Timetable change` announcement with `Before:` / `Now:` lines | ✅ PASS |
| 29 | `EMAIL_ENABLED=false`: rep posts a change | success; log `[EMAIL DISABLED] Would email N student(s)...` | ✅ PASS (logged for every action) |
| 30 | Wrong `EMAIL_PASS` with `EMAIL_ENABLED=true`: rep posts a change | rep still sees success (201), log shows `Email batch failed`, server keeps running | ✅ PASS (real Gmail 535 rejection caught and logged; `/api/health` still 200) |
| 31 | Only followers get email | email count = follower count | ✅ PASS (log showed 1 recipient = 1 follower of DEMO101) |
| 32 | Rep deletes an entry | 200 `Timetable entry deleted.` + `Class removed` announcement, entry's id nulled in old announcements (FK SET NULL) | ✅ PASS |
| 33 | Delete unknown entry / announcement | 404 | ✅ PASS |
| 34 | Passwords stored hashed | `password_hash` is `$2a$10$...` (60 chars), never the real password | ✅ PASS (checked in DB) |
| 35 | `npm run build` then one address serves everything | `/`, deep links, assets, API all on port 5000 | ✅ PASS |
| 36 | Unknown API path | JSON 404, not HTML | ✅ PASS |
| 37 | Dev proxy: Vite 5173 forwards `/api` to 5000 | works, no CORS errors | ✅ PASS |
| 38 | Register → lands on Timetable | UI test | ⬜ run yourself |
| 39 | Open a protected page while logged out | redirect to `/login` | ⬜ run yourself |
| 40 | Student opens `/dashboard` | redirected to `/`, no Rep Dashboard link | ⬜ run yourself |
| 41 | Follow then refresh page | button still shows Unfollow | ⬜ run yourself |
| 42 | Timetable filter by one course (dropdown) | only that course's classes | ⬜ run yourself |
| 43 | Log out then press Back | protected pages not shown | ⬜ run yourself |
| 44 | With real Gmail app password + follower | email `[DEMO101] Timetable change` arrives (check Spam) | ⬜ needs your real Gmail app password |
| 45 | Mobile width 375px | no horizontal scrolling on any page | ⬜ run yourself |

v2 additions to test by hand in the browser: tap "🔔 Enable lecture alerts"
and allow the browser prompt (Android Chrome) → post a change from the rep
account → the notification pops on the phone lock screen. On iPhone: Share →
Add to Home Screen first. Register with department/level/gender, then check
the Admin panel totals. Create an assistant code, register with it in a
private window, confirm the new account gets the Rep Dashboard.

## 9. Deployment on a free tier

Target: one free-tier web service ([PLACEHOLDER: chosen host]) running the
built app and API from one address.

```bash
# build command
cd client && npm install && npm run build && cd ../server && npm install
# start command
cd server && npm start
```

Set these on the host: `JWT_SECRET`, `REP_INVITE_CODE`,
`CLIENT_URL` (the live https address, no trailing slash), `EMAIL_ENABLED`,
`EMAIL_HOST`, `EMAIL_PORT`, `EMAIL_USER`, `EMAIL_PASS`, `EMAIL_FROM`,
`DB_FILE` (path on a persistent disk if offered). Leave `VITE_API_URL` empty —
the site and API share one address.

**Warnings (important for the defense):**

- Many free hosts delete local files on restart or redeploy, which erases the
  SQLite database. Create demo accounts shortly before the defense.
- Free services may sleep after inactivity and take about a minute to wake.
  Open the site 10 minutes before presenting.
- Some hosts restrict outgoing SMTP. If email fails online but works locally,
  demo email from the laptop.
- Gmail has daily sending limits [PLACEHOLDER: check current limit].

**Backup plan:** run locally (`npm run dev` in both folders, or build the
client and `npm start` in server). Keep screenshots of every page and of a
received email, plus a 3–5 minute screen recording.

## 10. API summary

Base path `/api`. Errors are always `{"error": "Human readable message"}`.

| Method | Path | Auth | Roles | Purpose |
|---|---|---|---|---|
| GET | `/api/health` | no | — | Health check |
| POST | `/api/auth/register` | no | — | Create account (`rep_code` optional → rep role) |
| POST | `/api/auth/login` | no | — | Log in, returns `{token, user}` |
| GET | `/api/auth/me` | yes | any | Current user from the database |
| GET | `/api/courses` | yes | any | All courses with `followed` flag |
| POST | `/api/courses` | yes | rep/admin | Add a course |
| POST | `/api/courses/:id/follow` | yes | any | Follow (idempotent) |
| DELETE | `/api/courses/:id/follow` | yes | any | Unfollow |
| GET | `/api/timetable` | yes | any | Entries; `?course=<id or code>`, `?mine=true` |
| POST | `/api/timetable` | yes | rep/admin | Add entry → `New class added` + emails |
| PUT | `/api/timetable/:id` | yes | rep/admin | Edit entry → `Timetable change` (Before/Now) + emails |
| DELETE | `/api/timetable/:id` | yes | rep/admin | Delete entry → `Class removed` + emails |
| GET | `/api/announcements` | yes | any | Newest first (max 100); `?course=`, `?mine=true` |
| POST | `/api/announcements` | yes | rep/admin | Post notice → emails followers |
| DELETE | `/api/announcements/:id` | yes | rep/admin | Delete (no email) |
| GET | `/api/events` | yes | any | Academic events, soonest first; `?course=`, `?mine=true` |
| POST | `/api/events` | yes | rep/admin | Post test/assignment/exam → emails + pushes followers |
| DELETE | `/api/events/:id` | yes | rep/admin | Delete event (no email) |
| GET | `/api/rep-codes` | yes | rep/admin | List my assistant rep codes |
| POST | `/api/rep-codes` | yes | rep/admin | Create an assistant rep code |
| DELETE | `/api/rep-codes/:id` | yes | rep/admin | Revoke a code (own codes; admin any) |
| GET | `/api/push/public-key` | yes | any | VAPID public key for subscribing |
| POST | `/api/push/subscribe` | yes | any | Save this device's push subscription |
| POST | `/api/push/unsubscribe` | yes | any | Remove this device's subscription |
| GET | `/api/admin/records` | yes | admin | All users + totals (department/level/gender) |
| GET | `/api/departments` | no | — | Official UNN faculty/department list (signup typeahead) |

Status codes: 200/201 success, 400 validation, 401 not logged in/invalid
token, 403 wrong role, 404 not found, 409 conflict, 500 unexpected.

## 11. Security notes

- Passwords hashed with bcryptjs, cost 10. The API never returns
  `password_hash`.
- Login and registration responses return a JWT (payload `{id, role, email}`)
  signed with `JWT_SECRET`; default expiry 7 days.
- Authorization is enforced on the server with `requireAuth` then
  `requireRole('rep','admin')`. Hiding buttons in the UI is only convenience.
- All SQL uses parameterized queries (`?` placeholders) — verified by search.
- Secrets live only in `.env` (git-ignored). `.env.example` has fake values.
- React renders user text as normal JSX text; `dangerouslySetInnerHTML` is
  never used — verified by search.
- Unexpected errors log full details on the server but return only a generic
  message to the client.
- JSON bodies are limited to 100kb; malformed JSON returns 400.

## 12. Limitations and future work

Limitations (state these honestly in the defense):

- Email only — no SMS or push notifications.
- No email verification and no forgot-password flow.
- Anyone with the rep code can become a rep (simple and explainable, but the
  code must be shared carefully).
- Last save wins if two reps edit the same entry at the same time.
- No clash detection between classes.
- No multi-department support.
- SQLite on free hosting may lose data without a persistent disk.
- Gmail daily sending limits apply.
- Push notifications cannot force through Do Not Disturb / silent mode (no
  app can, by design). They arrive as a normal loud lock-screen alert.
- On iPhone/iPad, push only works after "Add to Home Screen" (Apple rule);
  the button shows the student that instruction automatically.
- Push needs HTTPS, which the free Render deploy already provides.

Future work: SMS/push notifications, mobile app, many departments, admin
approval of reps, password reset by email, clash detection.

## 13. Demo script (about 7 minutes)

1. **0:00–0:30 — Problem.** Lecture changes get buried in WhatsApp groups.
   Reps need one place to post; students need to be alerted.
2. **0:30–1:30 — Architecture.** Show `docs/architecture.txt`: React app →
   Express API → SQLite file → Gmail. One language, one database file, one
   address in production.
3. **1:30–2:30 — Student journey.** Register as a student (short-password
   error first, then valid). Follow DEMO101 and DEMO102. Show the timetable
   grouped by day and the course filter.
4. **2:30–3:30 — Rep journey.** Log out, log in as `rep@example.com`. Open the
   Rep Dashboard. Show the add-entry form; deliberately set end time before
   start time to show the validation error.
5. **3:30–4:30 — The core feature.** Add a real entry ("Add and notify").
   Switch to the terminal: `[EMAIL DISABLED] Would email 2 student(s)`.
   Open Announcements: "New class added" with an orange Timetable change badge.
6. **4:30–5:30 — Edit flow.** Edit the venue of that entry ("Save change and
   notify"). Show the announcement with `Before:` and `Now:` lines. Mention
   students were emailed only because they follow that course.
7. **5:30–6:30 — Trust.** Show that a student cannot reach the dashboard, and
   (optional) that a student token gets 403 from `/api/announcements`. Show
   the database: `password_hash` is a bcrypt hash, never the password.
8. **6:30–7:00 — Limitations and future work.** Read section 12 briefly; end
   with the backup plan (screenshots/recording if the network fails).

## 14. Decisions made

Where the spec left an open choice, the simplest option was chosen and is
listed here (per the project rules):

1. **Built from scratch.** The referenced `lecture-timetable-board.zip` was
   not present in the workspace, so everything was written following the spec.
2. **Announcement message wording** for add/delete was not fixed by the spec:
   add = "A new class has been added to CODE." + slot line; delete = "A class
   has been removed from CODE." + slot line; edit always contains the
   required `Before:` and `Now:` lines.
3. **Deleting an unknown announcement** returns 404 `Announcement not found.`
   (spec only fixed 404 wording for courses and timetable entries).
4. **`GET /api/announcements?course=`** accepts a course id (as specified) and
   also a course code, mirroring the timetable endpoint for consistency.
5. **api.js functions accept an optional AbortController signal** so the
   Timetable/Announcements pages can cancel stale requests when a filter
   changes, as required.
6. **The frontend refreshes the user once on load** via `GET /api/auth/me` so
   a role changed in the database takes effect on the next visit.
7. **Two extra functional colours** (error/success box backgrounds and text)
   were added to `styles.css` beyond the six design tokens; the six tokens are
   used exactly as specified.
8. **A local `server/.env` was created with FAKE values** so `npm run dev`
   works immediately; the human must replace `JWT_SECRET`,
   `REP_INVITE_CODE` and the Gmail settings before real use.
9. **Edit announcements attach to the (possibly new) course.** If a rep moves
   an entry to a different course while editing, the "Timetable change"
   announcement and email go to the new course's followers; the Before/Now
   lines still describe exactly what changed.
10. **Test data was cleaned up after verification** — the shipped database
    contains only the seed data (2 users, 3 courses, 3 entries).
11. **Git repo initialised locally with an initial commit** and a clean zip
    (`lecture-timetable-board.zip`) produced for easy upload. Supabase was
    NOT integrated: the spec fixes SQLite as the database and Supabase cannot
    host an Express app — see `docs/github-and-supabase-guide.md` for how it
    could be added later if a supervisor requires it.
12. **Git identity placeholder** — the local repo's commit was authored as
    "Your Name <you@example.com>"; run `git config user.name/user.email` and
    `git commit --amend --reset-author` before pushing (guide, Part 1).
13. **v2 extensions were user-requested additions**, not part of the original
    spec: push notifications, academic events, the admin panel, assistant
    rep codes, and registration profile fields (see "v2 extensions" in the
    Overview). The original endpoints and behaviour are unchanged.
14. **Push uses plain web-push + VAPID** (free, no Firebase account needed).
    A generated key pair is provided; the human should generate a fresh pair
    for production (`npx web-push generate-vapid-keys`).
15. **Assistant codes are per-rep rows** in a `rep_invite_codes` table rather
    than changing the global env code, so reps can mint and revoke their own
    assistants without touching the server config.
16. **Events are a separate table** (not a new announcements `type`) because
    the announcements table has a CHECK constraint on `type` that SQLite
    cannot alter in place on existing databases; a separate table is simpler
    and keeps the events page clean.
17. **Departments are a fixed official list** (`server/src/utils/departments.js`,
    16 UNN faculties, 80 undergraduate departments, compiled from
    unn.edu.ng). The signup and add-course pages use a type-as-you-type
    search box (typeahead, v2.3 — replaced the plain dropdown) fed from this
    list, and registration validates against it (case/space variants are
    canonicalised). To correct or add a department, edit that one file.
    No live scraping of the school portal: registration must never depend
    on another website's uptime, and portal course lists are behind a
    student login anyway. Department course catalogs are imported on demand
    and baked into seed.js.
18. **Typeahead locks the input to the official list.** The input is a text
    box, not a select, so the client hardens it: suggestions come only from
    `/api/departments`, blur reverts text that does not exactly match a
    canonical department (normalising `&`/`.`/case/spacing), and the
    register form refuses to submit without a chosen department. The server
    still validates independently — a crafted API call without a valid
    department gets 400.
19. **Catalogs are majors-only, from official faculty sites.** For each
    seeded department only courses with the department's own course prefix
    are kept (no GSP/entrepreneurship/service courses, no electives, no
    postgraduate courses). Sources are the faculties' public "course
    modules" pages (physicalscs/arts/socialscs/management.unn.edu.ng),
    fetched once and baked into seed.js. Departments whose public pages are
    empty stubs or postgraduate-only (e.g. Nursing Sciences lists only 7xx
    MSc courses) stay empty until the real undergrad list is pasted from
    the student portal.

## 15. What the agent verified vs. what you must do

Verified by running (see section 8): all API behaviour, validation, role
checks, email-disabled logging, email-failure resilience with a real Gmail
rejection, single-address serving, dev proxy, bcrypt hashes, build.

Not verifiable by the agent (you must run these):

- UI flows marked ⬜ in the checklist (browser clicking).
- A real email arriving in a real inbox (needs your Gmail app password).
- 375px layout on real phones (quickly check in browser dev tools).

### Things the human must customise

1. `server/.env` (and the same values on the host) — real `JWT_SECRET`,
   `REP_INVITE_CODE`, `ADMIN_INVITE_CODE`, Gmail address + app password,
   `VAPID_PUBLIC_KEY`/`VAPID_PRIVATE_KEY`/`VAPID_SUBJECT`, and `CLIENT_URL`
   when deployed.
2. `[PLACEHOLDER]` course names, venues and lecturers in `server/src/seed.js`.
3. Brand name in `client/src/components/Navbar.jsx` and colours in
   `client/src/styles.css`.
4. Hosting provider, its environment variables, and persistent-disk settings.
5. Change the demo password `Password123` before any real use.
6. Report details: methodology, references and your own test results.
