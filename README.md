# Eduvia

[![CI](https://github.com/kamolbek-xusanov/ERP/actions/workflows/ci.yml/badge.svg)](https://github.com/kamolbek-xusanov/ERP/actions/workflows/ci.yml)

A management system for education centers. Admins run groups, schedules and payments, teachers run lessons and homework, and students follow their own progress.

![Admin dashboard](docs/screenshots/dashboard.jpg)

The dashboard shows the center as a building. A lit window is a class in progress, and the sun follows the real time in Tashkent. Drag it to see any hour of the day.

## Features

**Admin**
- Accounts for students and teachers
- Groups with a teacher, room, weekly schedule and payment plan, created in one step
- Room timetable with free and busy slots
- Payments, debtors, payment reminders and an audit log
- Dashboard with today's classes, overdue debt and monthly revenue

**Teacher**
- Lessons, attendance, homework, grading and exam results

**Student**
- Lessons and videos, homework submission, calendar, payments, XP and leaderboard

The interface is in Uzbek, Russian and English, has light and dark themes, and works on phones.

## Screenshots

| Groups | Payments |
| --- | --- |
| ![Groups](docs/screenshots/groups.jpg) | ![Payments](docs/screenshots/payments.jpg) |
| **Homework review** | **Student home** |
| ![Homework review](docs/screenshots/teacher-review.jpg) | ![Student home](docs/screenshots/student-home.jpg) |

<p>
  <img src="docs/screenshots/phone-dashboard.jpg" width="240" alt="Dashboard on a phone">
  <img src="docs/screenshots/phone-students.jpg" width="240" alt="Student list on a phone">
  <img src="docs/screenshots/phone-student.jpg" width="240" alt="Student home on a phone, dark theme">
</p>

All names and numbers are demo data.

## Tech stack

| Part | Tools |
| --- | --- |
| Backend | NestJS 11, TypeScript, PostgreSQL, TypeORM, JWT, bcrypt, Swagger |
| Frontend | React 18, TypeScript, Vite, TanStack Query, React Router |
| Tests | Jest, Supertest, Playwright, a temporary PostgreSQL server |

## Architecture

```mermaid
flowchart LR
  A[React client] -->|REST and JSON| B[NestJS API]
  B --> C[Guards: JWT and role]
  C --> D[Controllers per role]
  D --> E[Domain services]
  E -->|TypeORM| F[(PostgreSQL)]
  E --> G[Uploaded files on disk]
```

```
backend/
  src/       student, teacher, admin controllers and domain modules
  src/database/migrations/
  test/      end-to-end tests
frontend/
  src/       pages per role, layouts, components, scene, i18n, api
  e2e/       browser tests
```

### Main tables

```mermaid
erDiagram
  USERS ||--o{ GROUPS : teaches
  USERS ||--o{ GROUP_MEMBERS : joins
  GROUPS ||--o{ GROUP_MEMBERS : has
  GROUPS ||--o{ GROUP_SCHEDULE : "meets at"
  ROOMS |o--o{ GROUP_SCHEDULE : hosts
  GROUPS ||--o{ LESSONS : has
  LESSONS ||--o{ ATTENDANCE : records
  LESSONS ||--o| HOMEWORKS : gives
  HOMEWORKS ||--o{ SUBMISSIONS : receives
  GROUPS ||--o{ PAYMENT_PERIODS : bills
  GROUPS ||--o{ PAYMENTS : receives
  USERS ||--o{ PAYMENTS : pays
```

## Authentication

- Login returns a short access token (15 minutes) and a refresh token (7 days).
- A refresh token works once. Reusing an old one after a one-minute grace period closes every session of that user.
- Protected requests pass a JWT guard and a role guard: student, teacher or admin.
- Each token carries a version. Logout raises the version, so all older tokens stop working.
- Five failed logins lock that login and IP address for 15 minutes.

## Design decisions

- **No double booking.** Creating a group locks the teacher's row, so parallel requests cannot book one teacher twice. A unique constraint protects each room slot.
- **Group capacity.** Enrolment locks the group's row before it counts the members, and the room's row, so nobody can shrink the room at the same moment.
- **One transaction.** A group, its schedule and its payment plan are saved together or not at all.
- **Passwords.** Only a bcrypt hash is stored. A new password is shown to the admin once.
- **Debt.** Debt is the sum of the periods that fell due after the student joined, minus what the student paid to that group.

## Running locally

You need Node.js 20+. Docker and PostgreSQL are optional, because `npm run db:local` starts a local database.

**1. Backend**

```bash
cd backend
npm install
cp .env.example .env     # then set the two JWT secrets
npm run db:local         # keep this terminal open
```

In a second terminal:

```bash
cd backend
npm run migration:run
npm run seed             # demo data, development only
npm run start:dev        # http://localhost:3000/api/v1
```

**2. Frontend**

```bash
cd frontend
npm install
npm run dev              # http://localhost:5173
```

Demo accounts for local use and all settings are in [backend/README.md](backend/README.md) (in Uzbek).

## API

The API has 84 endpoints. In development, Swagger lists them all at `http://localhost:3000/docs`.

## Tests

```bash
cd backend
npm test                 # unit tests
npm run test:e2e         # end-to-end tests on a temporary database
```

```bash
cd backend && npm run build   # the browser tests start the built API
cd ../frontend
npm run test:e2e              # opens Edge on Windows, Chrome elsewhere
```

The end-to-end tests cover login, sessions, roles, scheduling conflicts, group capacity, payments and debts. The browser tests sign in as each role, open every menu page, record and cancel a payment, edit a room and check token renewal.

GitHub Actions runs the builds and all tests on every push to `main` and on pull requests.

## Production build

```bash
cd backend
npm run build
npm run migration:run:prod
npm run start:prod
```

Set `NODE_ENV=production` and `DB_SYNC=false`. For the frontend, `npm run build` writes static files to `frontend/dist`. Set `VITE_API_URL` to the API address before that build.

## Known limits

- The failed login counter is kept in memory, so a restart clears it.
- There is no live demo yet.
- Browser tests cover the main paths, not every form.
