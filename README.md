# Sweety | Blood Glucose Tracker

A full-stack, responsive blood glucose tracking web application built with **React**, **Node.js**, **Express.js**, **PostgreSQL**, and **Prisma ORM**, including optional bonus features (pagination, Recharts trend chart, Doctor role, Redis report caching, BullMQ daily reminder job, React Testing Library tests, and Docker Compose).

## Features

- **Authentication, Profile & Role-Based Access**
  - Register, login, and logout (with confirmation dialog) using bcrypt-hashed passwords and JWT bearer tokens.
  - Supports **Patient** and **Doctor** account roles, with neutral one-click demo quick-fill cards on login.
  - Protected **Profile** page (`/profile`) allowing users to update personal details and change passwords (`PUT /api/auth/me`); seeded demo account emails and passwords are locked so quick-fill login keeps working.
  - Isolated post-login glucose molecule animation forming the official transparent Sweety emblem (`prefers-reduced-motion` aware) with role-specific status copy (`"Preparing your readings…"` / `"Preparing your patients…"`).
  - Protected backend routes: user identity is always derived from the verified JWT, never from client-supplied IDs.
  - Complete account data isolation across all readings and reports.
  - Graceful expired/invalid token handling with automatic redirect to login.
- **Reading Management (CRUD)**
  - Track readings across 4 daily meal slots: `MORNING` (fasting), `AFTER_BREAKFAST`, `AFTER_LUNCH`, and `AFTER_DINNER`.
  - Add readings for today or any previous date; future dates are rejected.
  - Strict backend + frontend validation for required fields, whole-number integers, `40–600 mg/dL` range, duplicate date-slot prevention, and a maximum of 4 readings per day.
  - Transaction-safe concurrency protection using PostgreSQL row locking and a unique database constraint on `(userId, date, slot)`.
  - Filterable, paginated Reading History with edit modal (`Escape`/backdrop dismissible) and delete confirmation dialog.
- **Reports & Analytics**
  - **Daily Report:** selected date statistics + individual slot readings.
  - **Month-to-Date Report:** 1st of the selected month through the selected date inclusive.
  - **Monthly Report:** entire previous calendar month (handles year rollover and leap years).
  - Accurate highest, lowest, total count, and average rounded to one decimal place.
  - Empty states avoid misleading zero statistics and include a quick action to add a first reading.
  - Interactive glucose average trend chart built with **Recharts**.
  - Free client-side **CSV & PDF export** for Daily, Month-to-Date, and Monthly reports (patient & doctor views) plus filtered CSV export on Reading History.
- **Patients View for Doctors (Bonus)**
  - Doctors can assign/remove patients by email and inspect assigned patients' daily, month-to-date, and previous-month reports (plus trend chart) in read-only mode.
  - Strictly enforces both `DOCTOR` role and active doctor-patient assignment on the backend.
- **Redis Caching & BullMQ Reminders (Bonus)**
  - Report results are cached in Redis/Valkey (`sweety:report:<userId>:<type>:<date>`) and invalidated automatically whenever a user adds, edits, or deletes a reading. Gracefully falls back to PostgreSQL when Redis is unset or unavailable.
  - BullMQ daily reminder job checks all patients with fewer than 4 readings for the day and logs reminder entries (can also be run manually via `npm run job:reminders`).
- **Security, Performance & Observability**
  - HTTP security headers via `helmet` and auth rate limiting (`express-rate-limit`) on `/api/auth/login` and `/api/auth/register`.
  - Real PostgreSQL readiness probe on `GET /api/health` (`SELECT 1`, returns `503` if disconnected).
  - Structured JSON logger (`server/src/utils/logger.js`) and timezone-aware future-date validation via optional `X-Client-Timezone` (IANA) header with server-local fallback.
  - Frontend root `ErrorBoundary`, `React.lazy` + `Suspense` route code splitting (separating Recharts into a lazy chunk), and shared `ReportCard` component.
- **Continuous Integration (GitHub Actions)**
  - Automated compile, schema, lint/syntax, test, and production build checks on every push/PR to `main` and on manual dispatch (`.github/workflows/ci.yml`).

## Tech Stack

- **Backend:** Node.js, Express 5, PostgreSQL 16, Prisma ORM, bcrypt, JWT, dotenv, CORS, helmet, express-rate-limit, ioredis, BullMQ
- **Testing:** Jest + Supertest (isolated `sweety_test` database), Vitest + React Testing Library (`jsdom`)
- **Frontend:** React 19, Vite, React Router, Axios, Recharts, responsive CSS
- **Containers & CI:** Docker Compose (PostgreSQL 16, Redis 7, Express API, Nginx frontend), GitHub Actions (`actions/checkout@v7`, `actions/setup-node@v7`)

## Project Structure

```text
sweety/
├── .github/
│   └── workflows/
│       └── ci.yml
├── .env.example
├── client/
│   ├── .dockerignore
│   ├── .env.example
│   ├── Dockerfile
│   ├── index.html
│   ├── nginx.conf
│   ├── package.json
│   ├── public/
│   │   ├── favicon.png
│   │   └── sweety-logo.png
│   ├── vite.config.js
│   ├── vitest.config.js
│   └── src/
│       ├── api/
│       ├── components/
│       │   ├── BrandLogo.jsx
│       │   ├── ConfirmDialog.jsx
│       │   ├── ErrorBoundary.jsx
│       │   ├── GlucoseChartTooltip.jsx
│       │   ├── Icons.jsx
│       │   ├── Layout.jsx
│       │   ├── PostLoginAnimation.css
│       │   ├── PostLoginAnimation.jsx
│       │   ├── ReadingModal.jsx
│       │   ├── ReportCard.jsx
│       │   ├── RouteGuards.jsx
│       │   └── __tests__/
│       │       ├── PostLoginAnimation.test.jsx
│       │       ├── ReadingModal.test.jsx
│       │       └── ReportCard.test.jsx
│       ├── context/
│       ├── pages/
│       │   ├── DashboardPage.jsx
│       │   ├── DoctorPage.jsx
│       │   ├── HistoryPage.jsx
│       │   ├── LoginPage.jsx
│       │   ├── ProfilePage.jsx
│       │   ├── RegisterPage.jsx
│       │   └── ReportsPage.jsx
│       ├── styles/
│       ├── test/
│       └── utils/
│           ├── __tests__/
│           │   └── exportReport.test.js
│           ├── constants.js
│           └── exportReport.js
├── server/
│   ├── .dockerignore
│   ├── .env.example
│   ├── Dockerfile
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
│   │   ├── jobs/
│   │   ├── middleware/
│   │   ├── routes/
│   │   ├── services/
│   │   ├── utils/
│   │   ├── validators/
│   │   ├── app.js
│   │   └── server.js
│   └── tests/
├── screenshots/
│   ├── Add_Reading_Patient_Portal.png
│   ├── Assign_Doctor_Portal.png
│   ├── Create_Account_Page.png
│   ├── Doctor_Portal.png
│   ├── Export_Doctor_Portal.png
│   ├── Export_Patient_Portal.png
│   ├── Login_Page.png
│   └── Patient_Portal.png
├── docker-compose.yml
├── .gitignore
└── README.md
```

## Prerequisites

- Node.js 18+ (tested on Node v22)
- npm 9+
- PostgreSQL 16 running locally on port `5432`
- Optional: Redis/Valkey on port `6379` (for report caching & BullMQ worker)
- Optional: Docker Desktop (for `docker compose up`)

## Installation & Setup (Local)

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

Required/optional variables in `server/.env`:

- `DATABASE_URL`: PostgreSQL connection string for `sweety_db`
- `TEST_DATABASE_URL`: PostgreSQL connection string for `sweety_test` (optional; defaults to `sweety_test` derived from `DATABASE_URL`)
- `PORT`: Backend API port (default: `5001`; avoids macOS AirPlay Receiver conflict on port `5000`)
- `NODE_ENV`: `development`, `test`, or `production`
- `JWT_SECRET`: Secret used to sign and verify JWT tokens
- `JWT_EXPIRES_IN`: Token lifetime (e.g. `7d`)
- `CLIENT_URL`: Allowed frontend origin (e.g. `http://localhost:5173`)
- `REDIS_URL`: Optional Redis/Valkey URL (e.g. `redis://localhost:6379`)
- `REPORT_CACHE_TTL_SECONDS`: Cache TTL in seconds (default: `300`)
- `ENABLE_REMINDER_WORKER`: Set to `true` to enable the scheduled BullMQ reminder worker (requires `REDIS_URL`)
- `REMINDER_CRON`: Cron schedule for reminders (default: `0 20 * * *`)
- `DEMO_USER_PASSWORD`: Password assigned by `npm run db:seed` to local demo accounts (minimum 8 characters)

Optional variables in `client/.env`:

- `VITE_API_URL`: Backend API base URL (defaults to `/api`, proxied to `http://localhost:5001` by Vite in development)
- `VITE_DEMO_PASSWORD`: Optional local password for one-click login quick-fill (leave blank in production)

> Never commit real `.env` files or secrets to version control.

### 4. Apply Prisma Migrations & Seed Demo Data

```bash
cd server
npm run db:migrate
npm run db:seed
```

For the isolated test database, apply the schema migrations:

```bash
psql -h localhost -p 5432 -d sweety_test -f server/prisma/migrations/20261229172335_init/migration.sql
psql -h localhost -p 5432 -d sweety_test -f server/prisma/migrations/20261230153528_add_doctor_role/migration.sql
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

To run the daily reminder check manually without waiting for the cron schedule:

```bash
cd server
npm run job:reminders
# optionally pass a specific date: npm run job:reminders -- 2026-10-15
```

## Running with Docker Compose

When Docker is installed, copy the root environment example, fill in strong values for `POSTGRES_PASSWORD` and `JWT_SECRET`, and start PostgreSQL, Redis, the Express API, and the Nginx-served React frontend:

```bash
cp .env.example .env
# Edit .env and set POSTGRES_PASSWORD and JWT_SECRET
docker compose up --build
```

- Frontend: `http://localhost:5173`
- Backend API: `http://localhost:5001`
- PostgreSQL: `localhost:5432`
- Redis: `localhost:6379`

## Demo Account Credentials (Local Demo Only)

> **Important:** These accounts and sample readings are **for local demo purposes only**. Never reuse demo accounts or demo passwords in production.

After cloning, set `DEMO_USER_PASSWORD` (minimum 8 characters) in `server/.env` and run `npm run db:seed`. The seed script is idempotent and automatically assigns `demo@sweety.com` to `doctor@sweety.com`:

| Role | Name | Demo Email (Username) | Password |
| --- | --- | --- | --- |
| Patient | Sweety Demo | `demo@sweety.com` | Value of `DEMO_USER_PASSWORD` in `server/.env` |
| Doctor | Dr. Sweety Care | `doctor@sweety.com` | Value of `DEMO_USER_PASSWORD` in `server/.env` |

To enable one-click password auto-fill on the login page cards locally, also set the same value in `client/.env` as `VITE_DEMO_PASSWORD`.

## Continuous Integration (GitHub Actions)

Workflow file: [`.github/workflows/ci.yml`](.github/workflows/ci.yml)

- **Triggers:** Every `push` and `pull_request` to `main`, plus manual **`workflow_dispatch`** from GitHub's **Actions** tab.
- **Security & reliability:** Uses `actions/checkout@v7`, `actions/setup-node@v7`, Node.js 22, least-privilege `permissions: contents: read`, concurrency cancellation, and `timeout-minutes: 10` per job.
- **`server-check` job:** Spins up an ephemeral `postgres:16-alpine` service (`sweety_test`), installs via `npm ci`, runs `prisma validate`, `prisma generate`, `prisma migrate deploy`, `node --check` on every `.js` file under `src/` and `prisma/` plus `require('./src/app')`, and executes the full Jest suite.
- **`client-check` job:** Runs `npm ci`, executes all Vitest + React Testing Library tests, and verifies the Vite production build (`npm run build`).

## Running Automated Tests

### Backend (Jest + Supertest)

Runs against the isolated `sweety_test` database (a safety guard prevents tests from wiping any database whose name does not end in `_test`).

```bash
cd server
npm test
```

38 tests across 8 suites covering:
- Registration, duplicate email rejection, bcrypt hashing, omitted password hashes, login, JWT auth middleware
- Profile updates (`PUT /api/auth/me`), demo account email/password protection, strict email & password validation
- Health DB readiness probe & `helmet` security headers
- Calendar date, leap-year, and IANA timezone utilities
- Reading CRUD, validation rules, future-date rejection, duplicate slot, max 4/day, concurrent requests, cross-user isolation
- Daily, month-to-date, previous-month (including January rollover), one-decimal rounding, empty reports
- Doctor RBAC, patient assignment/removal, duplicate assignment prevention, unassigned access blocking, query param validation
- Redis report cache key scoping & per-user invalidation
- Daily reminder job selection query (patients with `< 4` readings only)

### Frontend (Vitest + React Testing Library)

```bash
cd client
npm test
```

17 tests across 4 suites covering `ReadingModal` validation/create/edit/duplicate-slot/`Escape`, `PostLoginAnimation` trigger/completion/role-specific captions/`prefers-reduced-motion`, shared `ReportCard` metrics/empty-state/export callbacks, and `exportReport` CSV escaping, formula-injection neutralization, HTML escaping, and filenames.

## API Endpoints

All protected endpoints require:

```text
Authorization: Bearer <jwt_token>
```

### Health
- `GET /api/health`

### Authentication & Profile
- `POST /api/auth/register` (`name`, `email`, `password`, optional `role`: `PATIENT` | `DOCTOR`)
- `POST /api/auth/login`
- `GET /api/auth/me`
- `PUT /api/auth/me` (`name`, `email`, optional `currentPassword` + `newPassword`; demo account email/password locked)

### Readings
- `POST /api/readings` (`date`, `slot`, `value`)
- `GET /api/readings` (supports `date`, `startDate`, `endDate`, `slot`, `sort`, `page`, `limit`)
- `GET /api/readings/:id`
- `PUT /api/readings/:id`
- `DELETE /api/readings/:id`

### Reports
- `GET /api/reports/daily?date=YYYY-MM-DD`
- `GET /api/reports/month-to-date?date=YYYY-MM-DD`
- `GET /api/reports/monthly?date=YYYY-MM-DD`

### Doctor Patients (`DOCTOR` role only)
- `GET /api/doctor/patients`
- `POST /api/doctor/patients` (`email`)
- `DELETE /api/doctor/patients/:patientId`
- `GET /api/doctor/patients/:patientId/readings`
- `GET /api/doctor/patients/:patientId/reports/daily?date=YYYY-MM-DD`
- `GET /api/doctor/patients/:patientId/reports/month-to-date?date=YYYY-MM-DD`
- `GET /api/doctor/patients/:patientId/reports/monthly?date=YYYY-MM-DD`

## Database Schema Overview

- **`users` (`User`)**: `id` (UUID, PK), `name`, `email` (unique), `password` (bcrypt hash), `role` (`PATIENT` | `DOCTOR`), `createdAt`, `updatedAt`
- **`doctor_patients` (`DoctorPatient`)**: `id` (UUID, PK), `doctorId` (FK → `users.id`, cascade), `patientId` (FK → `users.id`, cascade), `createdAt`, unique `(doctorId, patientId)`
- **`readings` (`Reading`)**: `id` (UUID, PK), `userId` (FK → `users.id`, cascade), `date` (`DATE`), `slot` (`ReadingSlot` enum), `value` (`INTEGER`), `createdAt`, `updatedAt`, unique `(userId, date, slot)`

## Screenshots & Demo Video

**Demo Recording (Google Drive):** [Watch the Sweety walkthrough video](https://drive.google.com/file/d/1LI3qr38mU8-Nnla7EL1s5uyLLQiyXOn9/view?usp=sharing)

### Authentication
| Login Page | Create Account |
| :---: | :---: |
| ![Login Page](screenshots/Login_Page.png) | ![Create Account Page](screenshots/Create_Account_Page.png) |

### Patient Portal
| Dashboard | Add Reading |
| :---: | :---: |
| ![Patient Portal](screenshots/Patient_Portal.png) | ![Add Reading](screenshots/Add_Reading_Patient_Portal.png) |

**Export Report**

![Patient Export Report](screenshots/Export_Patient_Portal.png)

### Doctor Portal
| Patients Overview | Assign Patient |
| :---: | :---: |
| ![Doctor Portal](screenshots/Doctor_Portal.png) | ![Assign Patient](screenshots/Assign_Doctor_Portal.png) |

**Export Report**

![Doctor Export Report](screenshots/Export_Doctor_Portal.png)

## Notes

### Assumptions
- Self-registration allows choosing `PATIENT` or `DOCTOR` to make testing the optional doctor role straightforward; in a production healthcare deployment, doctor accounts would require admin verification and explicit patient consent.
- Seeded demo accounts (`demo@sweety.com`, `doctor@sweety.com`) lock email and password changes in Profile so quick-fill login remains reliable for reviewers.
- Date validation for "future date" uses the optional `X-Client-Timezone` (IANA) request header sent by the browser, falling back safely to the server's local calendar date if omitted or invalid. Calendar dates are stored in PostgreSQL as `DATE` (no time component) and converted strictly as UTC midnight strings (`YYYY-MM-DD`) to prevent timezone shifting.
- Glucose range badges in the UI (`< 70` Low, `70–140` In range, `141–180` Elevated, `> 180` High) are informational only.
- Redis caching and BullMQ reminders are optional at runtime so the core app still works cleanly without Redis running.
- Docker Compose configuration is provided and validated structurally; Docker Desktop is not installed on the local development machine, so container runtime was not executed locally.

### Future Improvements
- Patient consent workflow / invite tokens for doctor assignments
- Real email/SMS/push notifications triggered by the BullMQ daily reminder worker
- Configurable target glucose ranges per patient
- End-to-end Playwright/Cypress browser tests
