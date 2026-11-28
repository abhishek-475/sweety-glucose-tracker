# Sweety – Blood Glucose Tracker

A small web app where a diabetes patient records up to 4 blood glucose readings a day and views daily, month-to-date and monthly reports.

**Stack:** React (Vite) · Node.js + Express · PostgreSQL (Docker) · JWT auth with bcrypt · Jest + Supertest

## Features

- Sign up and log in (passwords hashed with bcrypt, JWT sessions)
- Add, view, edit and delete readings (date, slot, value in mg/dl)
- Clear validation messages in the UI
- Daily, month-to-date and previous-month reports (highest, lowest, average, count)
- Friendly empty states when there are no readings
- Each user only sees their own readings
- Responsive, iOS-style interface with dark mode
- Bonus: `docker-compose.yml` that starts PostgreSQL

## Requirements

- Node.js 20.19 or newer, and npm
- Docker Desktop (runs PostgreSQL)
- Git

## Installation

```bash
git clone https://github.com/abhishek-475/sweety-glucose-tracker.git
cd sweety-glucose-tracker
```

Install the server and client packages:

```bash
cd server
npm install
cd ../client
npm install
cd ..
```

## Environment variables

Copy the example files. The defaults in `server/.env.example` match the Docker settings in `docker-compose.yml`, so the app works straight after copying. Change `JWT_SECRET` to your own long random value.

```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```

On Windows PowerShell:

```powershell
Copy-Item server\.env.example server\.env
Copy-Item client\.env.example client\.env
```

| File | Variable | Meaning |
|---|---|---|
| server/.env | `PORT` | API port (default 5000) |
| server/.env | `DATABASE_URL` | PostgreSQL connection string |
| server/.env | `TEST_DATABASE_URL` | Separate database used by the tests |
| server/.env | `CLIENT_URL` | Allowed frontend origin (CORS) |
| server/.env | `JWT_SECRET` | Secret used to sign tokens (use a long random value) |
| server/.env | `JWT_EXPIRES_IN` | Token lifetime, e.g. `7d` |
| server/.env | `APP_TIMEZONE` | Timezone used for "today" (default `Asia/Kolkata`) |
| client/.env | `VITE_API_URL` | API base URL (default `http://localhost:5000/api`) |

## Database setup

PostgreSQL runs in Docker. Make sure Docker Desktop is running, then from the repo root:

```bash
docker compose up -d
```

This starts PostgreSQL 16 and creates the `sweety` database with the tables from `server/db/schema.sql` (the file runs automatically the first time the container starts).

Wait a few seconds for PostgreSQL to start, then create the separate database used by the tests:

```bash
docker compose exec db psql -U sweety -c "CREATE DATABASE sweety_test;"
docker compose exec -T db psql -U sweety -d sweety_test < server/db/schema.sql
```

PowerShell version of the last command:

```powershell
Get-Content server\db\schema.sql | docker compose exec -T db psql -U sweety -d sweety_test
```

Useful to know:

- To reset the database completely: `docker compose down -v`, then `docker compose up -d` (and create `sweety_test` again).
- If Docker reports a name conflict for `sweety-db`, remove the old container with `docker rm -f sweety-db` and run `docker compose up -d` again.

## Seed demo data

The database must be running.

```bash
cd server
npm run seed
```

This creates a demo user with sample readings from the 1st of last month until today (safe to run again):

- Email: `demo@sweety.com`
- Password: `Demo@1234`

## Run the app

Start the server (http://localhost:5000):

```bash
cd server
npm run dev
```

In a second terminal, start the client (http://localhost:5173):

```bash
cd client
npm run dev
```

Open http://localhost:5173 and log in with the demo user, or create a new account.

## Run the tests

The database must be running and the `sweety_test` database must exist (see Database setup).

```bash
cd server
npm test
```

The tests empty the tables of the `sweety_test` database only. They never touch your development data.

They cover the validation rules, the date-range helpers (including the January edge case), password hashing, login, the duplicate and limit rules, per-user data isolation and the report numbers.

## API summary

All routes except register, login and health need the header `Authorization: Bearer <token>`.

| Method | Route | Purpose |
|---|---|---|
| GET | `/api/health` | Server and database check |
| POST | `/api/auth/register` | Create account |
| POST | `/api/auth/login` | Log in |
| GET | `/api/auth/me` | Current user |
| GET | `/api/readings?date=YYYY-MM-DD` | List readings (optionally for one date) |
| POST | `/api/readings` | Add a reading `{date, slot, value}` |
| PUT | `/api/readings/:id` | Edit a reading |
| DELETE | `/api/readings/:id` | Delete a reading |
| GET | `/api/reports?date=YYYY-MM-DD` | Daily, month-to-date and monthly reports |

Slots: `morning`, `after_breakfast`, `after_lunch`, `after_dinner`.

## Validation rules

Checked in this order, on the server (the UI shows the message):

1. Value is required: "Please enter a glucose value."
2. Whole number between 40 and 600: "Value must be between 40 and 600 mg/dl."
3. Date not in the future: "Date cannot be in the future."
4. One reading per slot per day: "You already have a(n) <slot> reading for this date."
5. Maximum 4 readings per day: "You can add only 4 readings per day."

The database also enforces the value range and the unique `(user, date, slot)` rule as a safety net.

## Screenshots and demo

Screen recording: [Watch the demo](ADD-YOUR-RECORDING-LINK-HERE)

| Login | Dashboard | Reports |
|---|---|---|
| ![Login](docs/login.png) | ![Dashboard](docs/dashboard.png) | ![Reports](docs/reports.png) |

## Notes

### Assumptions

- **Reports:** the "previous month" report is the whole calendar month before the selected date's month (for January it is December of the previous year). Month-to-date runs from the 1st of the selected month up to and including the selected date.
- **Averages** are rounded to 1 decimal place in the database.
- **Dates** are plain `YYYY-MM-DD` values (not timestamps), so there are no timezone shifts. "Today" for the future-date check uses the `APP_TIMEZONE` setting (default India time).
- **Duplicate vs. maximum rule:** there are 4 slots and one reading per slot, so a 5th reading on a day is always a duplicate slot. I check the duplicate rule first because its message is more specific. The "4 per day" check stays as an extra safeguard.
- **Editing** a reading re-runs all rules, ignoring the reading being edited so it does not clash with itself.
- **Passwords:** I used the `bcryptjs` package (a pure JavaScript bcrypt implementation) because it installs on any machine without build tools. The algorithm is bcrypt with 10 rounds.
- **Data privacy:** every readings and reports query is filtered by the logged-in user's id. Another user's reading returns 404.
- **Server rules:** validation happens on the server, and the UI shows the server's message, so the rules live in one place.
- The login token is kept in `localStorage` for simplicity.
- This was my first project using PostgreSQL. I previously used MongoDB, so I learned tables, constraints and SQL for this assignment.

### What I would improve with more time

- Frontend tests with React Testing Library for the reading form
- Pagination for `GET /readings`
- A line chart of readings over the month
- Database migrations instead of a single `schema.sql`
- Refresh tokens and an httpOnly cookie instead of `localStorage`
- Rate limiting on login, and stronger password rules
- Store the user's timezone instead of one app-wide timezone
- A CI pipeline (GitHub Actions) that runs the tests on every push
- Highlight readings outside the normal range in the UI