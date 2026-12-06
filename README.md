# CPVERSE — Competitive Programming Universe

CPVERSE is a full-stack, gamified competitive programming platform combining an interactive 19-node DSA Universe skill map, Monaco coding IDE, Judge0 hidden-test-case judging, real-time Socket.io virtual contests, an interactive Algorithm Arena, Solution Hub editorials, quests, achievements, leaderboards, and an RBAC Admin Control Panel.

---

## Architecture & Tech Stack

- **Frontend (`frontend/`)**: React 18, TypeScript, Vite, Tailwind CSS, Framer Motion, Lucide React, React Router, Monaco Editor (`@monaco-editor/react`), React Flow (`@xyflow/react`), Recharts, TanStack Query, Axios, Socket.io Client, Zod.
- **Backend (`backend/`)**: Node.js, Express.js, TypeScript, Prisma ORM, PostgreSQL, Socket.io, JWT, bcryptjs, Helmet, CORS, Express Rate Limit, Zod.
- **Code Execution**: Server-side Judge0 API integration (never exposes Judge0 credentials in frontend code; never fakes execution if unconfigured).

---

## Local Setup Instructions

### 1. Prerequisites
- Node.js 20+
- PostgreSQL 15+ (local or hosted)

### 2. Backend Setup
```bash
cd backend
cp .env.example .env
# Edit DATABASE_URL, JWT_SECRET, and optional credentials in .env
npm install
npx prisma generate
npx prisma db push
npm run prisma:seed
npm run dev
```
The backend API & Socket.io server runs on `http://localhost:4000`.

### 3. Frontend Setup
```bash
cd frontend
npm install
npm run dev
```
The frontend dev server runs on `http://localhost:5173` and proxies `/api` and `/socket.io` to `http://localhost:4000`.

---

## External API Credentials & Optional Integrations

Features that rely on external credentials are cleanly isolated and degrade gracefully:

| Feature | Required Env Variables (in `backend/.env`) | Behavior When Unconfigured |
| --- | --- | --- |
| **Judge0 Code Execution & Contest Judging** | `JUDGE0_API_URL` (plus `JUDGE0_API_KEY` & `JUDGE0_API_HOST` if using RapidAPI) | IDE shows a clear setup notice and `/api/ide/run` returns HTTP `503` (`JUDGE0_NOT_CONFIGURED`). Execution is never faked. |
| **Google OAuth** | `GOOGLE_CLIENT_ID` | Email/password signup & login work normally; `/api/auth/google` returns `503` (`GOOGLE_OAUTH_NOT_CONFIGURED`) until configured. |
| **Codeforces Problem Sync** | None (uses public `codeforces.com/api/problemset.problems`) | Syncs curated Codeforces metadata with official links; falls back to seeded problems if offline/rate-limited. |

---

## Seeded Demo & Admin Accounts

Demo accounts are clearly labeled `[Demo]` in the database and UI:

- **Admin Account**: `admin@cpverse.dev` / `Admin@123` (Role: `ADMIN`, access to `/admin`)
- **Demo Grandmaster**: `nova@cpverse.dev` / `Demo@123`
- **Demo Master**: `cipher@cpverse.dev` / `Demo@123`
- **Demo Diamond**: `orion@cpverse.dev` / `Demo@123`
- **Demo Platinum**: `lyra@cpverse.dev` / `Demo@123`

---

## Deployment

- **Frontend (Vercel)**: Deploy `frontend/` using `frontend/vercel.json` and set `VITE_API_URL` to your deployed backend URL (e.g. `https://cpverse-api.onrender.com/api`).
- **Backend + PostgreSQL (Render / Railway)**: Use `render.yaml` or `backend/Dockerfile`, configure `DATABASE_URL`, `JWT_SECRET`, `FRONTEND_URL`, and optional `JUDGE0_*` / `GOOGLE_CLIENT_ID` environment variables.
