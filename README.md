# The Job Journal

A case file for your own job search. Log every application, move it through
the stages, write notes as things happen, and see what the whole search is
telling you. An AI reads each posting for you and writes a short summary of
your week.

## Live

- **App:** https://jobjournal-ph.vercel.app
- **API:** https://job-journal-api.onrender.com

The API is on Render's free tier, which sleeps when idle. The first request
after a quiet spell can take 20 to 30 seconds.

## Features

### New entry
- Company, role, platform (required), job type, a link to the post, and the
  posting text pasted as written
- Filing an entry saves it and reads the posting in the same step (see
  [The AI parts](#the-ai-parts))

### Records
- Applications are grouped into one +/- row per month. The current month
  starts open, and each month shows its count and a stage summary
- Each row shows the platform with its brand color, a job type tag, the date,
  and a stage dropdown. Long names are cut with "..." and show in full on hover
- Expand a row to change the applied date, platform, job type, and link, and to
  read the saved posting
- The **logbook** is one dated list of every stage change and every note you
  write. Notes can be added, edited, and deleted. A stage change can be
  deleted too, except the first one, and deleting the latest one puts the
  application back at its previous stage

### Insights
- **This week:** a short note about the last 7 days, written when you press a
  button. The facts it was written from can be opened under
- **Right now:** how many applications sit at each stage
- **Where applications have been:** how many ever reached each stage
- **Employer responses:** for each platform and job type, one square per
  application, filled when it responded. A period picker covers the last 30
  days, the last 3 months, or all time. Past 20 applications, one square stands
  for several, and the key says how many
- **Requirements at a glance:** how many postings require a degree, and how many
  years of experience they ask for
- **What keeps getting asked for:** the skills that appear most across postings
- **Gone quiet past 30 days:** closed by default, with a `ghost` link on
  each row

## The AI parts

The AI is used in three places, and the rest of the app never depends on it
succeeding.

| What | When | What it does |
|---|---|---|
| Reading a posting | When you file an entry, or press `read posting` on an older one | Pulls out the skills, whether a degree is required, and the fewest years of experience asked |
| Weekly summary | When you press the button on the insights page | Puts the last 7 days into a few sentences |
| Nothing else | | Counts, charts, and the quiet list are all SQL |

## Project structure

```
backend/
  src/
    db/            schema.ts, index.ts
    routes/        applications.ts, journal.ts, dashboard.ts    the URLs
    controllers/   applications.ts, journal.ts, dashboard.ts    check the request, send the reply
    services/      applications.ts, journal.ts, dashboard.ts,
                   summary.ts, llmExtract.ts                    queries, rules, and the AI
    validators/    schemas.ts
    index.ts
  drizzle/         migrations, committed
frontend/
  public/          favicon and the share image
  src/
    api/           one file per area, and every call to the backend
    hooks/         what a page loads, and what it can do
    components/    records/ and insights/
    lib/           stages, dates, platforms, months
    pages/         short, they only put components in order
    styles/        base.css, forms.css, records.css, insights.css
    App.tsx
```

A request moves through three layers. A route matches the URL, a controller
checks the request and sends the reply, and a service does the work. Only
services talk to the database, and none of them knows about requests.

## API

| Route | Does |
|---|---|
| `POST /applications` | File an entry and read its posting |
| `GET /applications` | List everything, newest first |
| `PATCH /applications/:id/stage` | Change the stage and add a logbook entry |
| `PATCH /applications/:id/date` | Change the applied date |
| `PATCH /applications/:id/details` | Change platform, job type, and link |
| `POST /applications/:id/reread` | Read a saved posting again |
| `DELETE /applications/:id` | Delete an application and everything under it |
| `GET /applications/:id/timeline` | Stage changes and notes in one dated list |
| `POST /applications/:id/notes` | Add a note |
| `PATCH` / `DELETE /applications/:id/notes/:noteId` | Edit or delete a note |
| `DELETE /applications/:id/stage-events/:eventId` | Remove a stage change |
| `GET /dashboard` | The insights numbers |
| `GET /dashboard/responses?period=month\|quarter\|all` | Employer responses for a period |
| `GET` / `POST /dashboard/summary` | Read, or write, the weekly summary |
| `GET /api/health` | A quick check that the server is up |

## Database

Four tables:
- `applications`: company, role, posting, current stage, applied date, platform,
  job type, link, degree, and minimum years
- `stage_events`: one row for every stage change, so history is never overwritten
- `job_requirements`: the skills read from each posting
- `notes`: your dated notes, one per row

## Running it locally

You need Node.js 20.19 or newer, a PostgreSQL database (local, or a free one on
Neon), and a free Groq API key.

```bash
cd backend
cp .env.example .env     # fill in DATABASE_URL and GROQ_API_KEY
npm install
npx drizzle-kit migrate  # applies every migration in drizzle/
npm run dev              # http://localhost:4000
```

```bash
cd frontend
npm install
npm run dev              # http://localhost:5173
```

| Variable | Where | What |
|---|---|---|
| `DATABASE_URL` | backend | PostgreSQL connection string |
| `GROQ_API_KEY` | backend | Groq API key |
| `PORT` | backend | Optional, defaults to 4000 |
| `VITE_API_URL` | frontend | Optional, defaults to `http://localhost:4000` |

Run `npx drizzle-kit generate` only after you change `schema.ts`. It writes a
new migration, and `migrate` applies it.

## Deploying

- **Database:** Neon
- **Backend:** Render, with the root directory `backend`, build command
  `npm install && npm run build`, start command `npm start`, and the two backend
  variables set in its dashboard
- **Frontend:** Vercel, with the root directory `frontend`, the Vite preset, and
  `VITE_API_URL` pointing at the Render URL

Migrations don't run on deploy. Before merging a branch that adds one, run it
against the production database by hand, with the connection string in quotes:

```bash
DATABASE_URL='your-connection-string' npx drizzle-kit migrate
```

## License

MIT
