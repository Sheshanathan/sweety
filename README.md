# Sweety — Blood Glucose Tracker

A full-stack, responsive blood glucose tracking web application built with **React**, **Node.js**, **Express.js**, **PostgreSQL**, and **Prisma ORM**.

## Features

- **Authentication & Security**
  - Register, login, and logout using bcrypt-hashed passwords and JWT bearer tokens.
  - Protected backend routes — user identity is always derived from the verified JWT, never from client-supplied IDs.
  - Complete account data isolation across all readings and reports.
  - Graceful expired/invalid token handling with automatic redirect to login.
- **Reading Management (CRUD)**
  - Track readings across 4 daily meal slots: `MORNING` (fasting), `AFTER_BREAKFAST`, `AFTER_LUNCH`, and `AFTER_DINNER`.
  - Strict backend + frontend validation for required fields, whole-number integers, `40–600 mg/dL` range, future-date prevention, duplicate date-slot prevention, and a maximum of 4 readings per day.
  - Transaction-safe concurrency protection using PostgreSQL row locking and a unique database constraint on `(userId, date, slot)`.
  - Filterable, paginated Reading History with edit modal and delete confirmation dialog.
- **Reports & Analytics**
  - **Daily Report:** selected date statistics + individual slot readings.
  - **Month-to-Date Report:** 1st of the selected month through the selected date inclusive.
  - **Monthly Report:** entire previous calendar month (handles year rollover and leap years).
  - Accurate highest, lowest, total count, and average rounded to one decimal place.
  - Empty states avoid misleading zero statistics and include a quick action to add a first reading.
  - Interactive glucose average trend chart built with **Recharts**.

## Tech Stack

- **Backend:** Node.js, Express 5, PostgreSQL 16, Prisma ORM, bcrypt, JSON Web Tokens, dotenv, CORS
- **Testing:** Jest, Supertest (isolated `sweety_test` database)
- **Frontend:** React 19, Vite, React Router, Axios, Recharts, responsive CSS

## Project Structure

```text
sweety/
├── client/
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   ├── vite.config.js
│   └── src/
│       ├── api/
│       ├── components/
│       ├── context/
│       ├── pages/
│       ├── styles/
│       └── utils/
├── server/
│   ├── .env.example
│   ├── jest.config.js
│   ├── package.json
│   ├── prisma.config.ts
│   ├── prisma/
│   │   ├── migrations/
│   │   ├── schema.prisma
│   │   └── seed.js
│   ├── src/
│   │   ├── config/
│   │   ├── controllers/
│   │   ├── middleware/
│   │   ├── routes/
│   │   ├── services/
│   │   ├── utils/
│   │   ├── validators/
│   │   ├── app.js
│   │   └── server.js
│   └── tests/
├── .gitignore
└── README.md
```

## Prerequisites

- Node.js 18+ (tested on Node v22)
- npm 9+
- PostgreSQL 16 running locally on port `5432`

## Installation & Setup

### 1. Install dependencies

```bash
cd server
npm install

cd ../client
npm install
```

### 2. PostgreSQL Database Setup

Create the development database (and an isolated test database for Jest):

```bash
createdb -h localhost -p 5432 sweety_db
createdb -h localhost -p 5432 sweety_test
```

### 3. Environment Configuration

Copy the example environment files and update values for your machine:

```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```

Required variables in `server/.env`:

- `DATABASE_URL` — PostgreSQL connection string for `sweety_db`
- `TEST_DATABASE_URL` — PostgreSQL connection string for `sweety_test` (optional; defaults to `sweety_test` derived from `DATABASE_URL`)
- `PORT` — Backend API port (default: `5001`; avoids macOS AirPlay Receiver conflict on port `5000`)
- `NODE_ENV` — `development`, `test`, or `production`
- `JWT_SECRET` — Secret used to sign and verify JWT tokens
- `JWT_EXPIRES_IN` — Token lifetime (e.g. `7d`)
- `CLIENT_URL` — Allowed frontend origin (e.g. `http://localhost:5173`)

Optional variable in `client/.env`:

- `VITE_API_URL` — Backend API base URL (defaults to `/api`, proxied to `http://localhost:5001` by Vite in development)

> Never commit real `.env` files or secrets to version control.

### 4. Apply Prisma Migrations & Seed Demo Data

```bash
cd server
npm run db:migrate
npm run db:seed
```

For the isolated test database, apply the schema SQL once:

```bash
psql -h localhost -p 5432 -d sweety_test -f server/prisma/migrations/20261229172335_init/migration.sql
```

### 5. Start the Application

Start the backend API server:

```bash
cd server
npm run dev
# or production start:
npm start
```

In a second terminal, start the React frontend:

```bash
cd client
npm run dev
```

Open `http://localhost:5173` in your browser.

## Demo Account Credentials

Use these credentials after running `npm run db:seed`:

- **Name:** Sweety Demo
- **Email:** `demo@sweety.com`
- **Password:** `Sweety@123`

The seed script is idempotent — running `npm run db:seed` multiple times will not duplicate readings.

## Running Automated Tests

Backend tests run against the isolated `sweety_test` database (a safety guard prevents tests from wiping any database whose name does not end in `_test`).

```bash
cd server
npm test
```

Test coverage includes:
- Registration, duplicate email rejection, bcrypt hashing, omitted password hashes
- Login success/failure, JWT auth middleware protection
- Reading CRUD, missing/non-integer/out-of-range glucose validation
- Missing date/slot validation, future-date rejection
- Duplicate date-slot rejection, max 4 readings/day limit, concurrent submission safety
- Cross-user access isolation (GET/PUT/DELETE)
- Daily, month-to-date, previous-month (including January rollover), one-decimal rounding, and empty report responses

## API Endpoints

All reading and report endpoints require the header:

```text
Authorization: Bearer <jwt_token>
```

### Health
- `GET /api/health` — API health check

### Authentication
- `POST /api/auth/register` — Create a new user account
- `POST /api/auth/login` — Authenticate and receive a JWT
- `GET /api/auth/me` — Fetch the authenticated user profile

### Readings
- `POST /api/readings` — Create a reading (`date`, `slot`, `value`)
- `GET /api/readings` — List user readings (supports `date`, `startDate`, `endDate`, `slot`, `sort`, `page`, `limit`)
- `GET /api/readings/:id` — Fetch a single reading owned by the user
- `PUT /api/readings/:id` — Update a reading owned by the user
- `DELETE /api/readings/:id` — Delete a reading owned by the user

### Reports
- `GET /api/reports/daily?date=YYYY-MM-DD` — Daily stats and slot readings
- `GET /api/reports/month-to-date?date=YYYY-MM-DD` — Month-to-date stats and daily average series
- `GET /api/reports/monthly?date=YYYY-MM-DD` — Previous calendar month stats and daily average series

## Database Schema Overview

- **`users` (`User`)**
  - `id` (UUID, PK), `name`, `email` (unique), `password` (bcrypt hash), `createdAt`, `updatedAt`
- **`readings` (`Reading`)**
  - `id` (UUID, PK), `userId` (UUID, FK → `users.id`, `ON DELETE CASCADE`), `date` (`DATE`), `slot` (`ReadingSlot` enum), `value` (`INTEGER`), `createdAt`, `updatedAt`
  - Unique constraint on `(userId, date, slot)` and index on `(userId, date)`

## Screenshots

Run the application locally to capture and add screenshots to `docs/screenshots/`:
- Login & Registration views
- Dashboard with daily KPI cards & slot breakdown
- Reading History with filters & pagination
- Reports view with Recharts glucose trend chart

## Assumptions

- Date validation for "future date" compares `YYYY-MM-DD` strings against the server's local calendar date.
- Calendar dates are stored in PostgreSQL as `DATE` (no time component) and converted strictly as UTC midnight strings (`YYYY-MM-DD`) to prevent timezone shifting.
- Glucose range badges in the UI use common educational bands (`< 70` Low, `70–140` In range, `141–180` Elevated, `> 180` High) and are informational only.
- Existing PostgreSQL user and `sweety_db` database configuration on macOS Homebrew were preserved untouched.

## Future Improvements

- Export reports to CSV or PDF
- Configurable target glucose ranges per user
- Email/password reset workflow
- Docker Compose configuration for containerized local deployment
- End-to-end Playwright/Cypress browser tests
