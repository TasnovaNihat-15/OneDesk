# SUST OneDesk

A web portal for Grade Sheet, Transcript and Certificate applications at SUST: student
applications, clearance, and a seven-stage staff workflow from scrutiny to collection.
React (Vite) frontend, Node/Express API, MySQL.

## Requirements
- Node.js 20 or newer
- MySQL 8

## Setup (one command)
1. Copy `.env.example` to `.env` inside `backend/` and fill in your MySQL details and a long random `JWT_SECRET`.
2. From the repo root:
   ```
   npm run setup
   ```
   This installs both apps, creates the database and tables if they do not exist, applies any
   missing migrations, and loads the demo accounts. Running it again is safe and keeps existing data.
3. Start the two apps in separate terminals:
   ```
   npm run dev:backend      # http://localhost:4000
   npm run dev:frontend     # http://localhost:5173
   ```

Demo accounts and test scenarios: see [docs/TESTER_GUIDE.md](docs/TESTER_GUIDE.md).
The demo password is `demo123` locally. In production it comes from `DEMO_PASSWORD`.

## Environment variables (`backend/.env`)
| Variable | Meaning |
| --- | --- |
| `NODE_ENV` | `development` locally, `production` on the server (turns on Secure cookies) |
| `PORT` | API port (default 4000) |
| `FRONTEND_URL` | The frontend's address, without a trailing slash |
| `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` | MySQL connection |
| `JWT_SECRET` | Signs login cookies. In production: 32 or more random characters |
| `DEMO_PAYMENT` | `true` simulates payments. No money moves |
| `DEMO_PASSWORD` | Shared password for demo accounts. Required when seeding production |
| `UPLOAD_DIR` | Optional. Folder for uploaded files. In production, a persistent volume |

Secrets live only in environment variables or `.env`. `.env` is not committed.

## Useful commands (run in `backend/`)
| Command | What it does |
| --- | --- |
| `npm run db:setup` | Create tables if missing, migrate, seed. Never drops anything |
| `npm run db:migrate` | Bring an existing database up to date |
| `npm run seed` | Load or refresh demo data. Keeps changed passwords unless `SEED_RESET_PASSWORDS=true` |
| `npm run db:reset` | Development only. Drops every table, rebuilds, re-seeds |

## Project layout
```
backend/    Express API (routes, services, workflow rules in config/stageRules.js)
frontend/   React app
db/         schema.sql
docs/       API contract and tester guide
```

## Production
Frontend on Vercel (root directory `frontend`), API and MySQL on Railway (root directory `backend`).
Vercel forwards `/api/*` to the API, so cookies stay first-party.