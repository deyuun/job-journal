# The Job Journal

A quiet place to keep track of job applications.

**Live:** [thejobjournal.asia](https://thejobjournal.asia)

<img width="1600" height="1580" alt="The records page" src="https://github.com/user-attachments/assets/a6a8f339-de1c-46b8-b409-c3bfc7091d5a" />


## Why I made it

I was applying for junior developer jobs and losing track of them. I could tell
you how many I had sent, but not where they usually stopped, or what the
postings kept asking for. So I built something that could answer that from my
own applications.

I use it for my own job search.

## What it does

- **Keeps every application** with its company, role, platform, posting and notes
- **Follows each one** from applied to interview, offer, rejected or ghosted
- **Reads the posting** and picks out the skills, degree and years of experience
- **Points out the quiet ones** that haven't moved in 30 days
- **Shows what's working:** how far applications get, which platforms reply, and
  which skills come up most
- **Writes two sentences about the week**, using numbers the backend counted
- **Lets you leave with everything:** download all your records as a CSV file

You can try it without an account. Guest entries stay in your browser.

<img width="1600" height="2042" alt="insights" src="https://github.com/user-attachments/assets/72d68c04-7a7f-45f7-b3c0-981370f59608" />

## Built with

| Part | Tools |
|---|---|
| Frontend | React, TypeScript, Vite, plain CSS |
| Backend | Node.js, Express, TypeScript, Zod |
| Database | PostgreSQL, Drizzle |
| Sign-in | Better Auth, with a code sent by email through Resend |
| AI | gpt-oss-20b on Groq |
| Hosting | Vercel and Neon |

## How it's put together

```
backend/
  src/
    routes/        the URLs
    controllers/   check the request and send the reply
    services/      the rules, the queries and the AI
    validators/    what a valid request looks like
    db/            the tables
  drizzle/         database migrations
  tests/
frontend/
  src/
    pages/         short, they only put components in order
    components/
    hooks/         what a page loads, and what it can do
    api/           every call to the backend
    lib/           stages, dates, platforms, months
    styles/
```

A request moves through three layers. A route matches the URL, a controller
checks the request and sends the reply, and a service does the work. Only
services talk to the application data, and none of them knows about requests.

## Some choices I made

**Every stage change is saved, not only the latest one.** A rejected application
may have reached an interview first. With only the current stage, that would be
lost, and the insights would be wrong.

**The AI reads, but it doesn't count.** It picks facts out of a posting and puts
the week into words. All the numbers come from the database and the backend. If
the AI fails, your entry is still saved, and you can read the posting again later.

**The AI's answer isn't trusted.** It can be cut off, wrapped in other text, or
say a job needs 99 years of experience. The backend checks everything before
saving it.

**Each skill has one name.** Postings say "JS", "Javascript" and "JavaScript".
Those count as one skill, while Java and JavaScript stay separate.

**No passwords.** You sign in with a code sent to your email, so there is no
password to store or leak.

## Run it on your computer

You need Node.js 20.19 or newer, a PostgreSQL database, and a free Groq API key.

```bash
# Backend
cd backend
npm install
cp .env.example .env    # then fill in your own values
npm run db:migrate      # creates the tables
npm run dev             # http://localhost:4000
```

```bash
# Frontend, in a second terminal
cd frontend
npm install
npm run dev             # http://localhost:5173
```

With `SEND_REAL_EMAILS=false`, sign-in codes are printed in the backend terminal
and no email is sent.

## Tests

```bash
cd backend
npm test
```

They cover how skills are named and counted, and how the AI's answers are read.
Groq is replaced by a fake answer, so they are free and need no internet.

## Deploying

The frontend and the backend are two Vercel projects from this one repo, and the
database is on Neon. Merging into `main` deploys both.

Migrations don't run on deploy. Before merging a branch that adds one, run it on
the live database by hand.

## License

MIT

---

Made by Dean Harley Pal
