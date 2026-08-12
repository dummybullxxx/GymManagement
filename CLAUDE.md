# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

A gym management system for combat sports (BJJ, Muay Thai, Boxing, MMA, etc.) with three user roles: **admin**, **coach**, and **athlete**. The project is split into:

- `server/` — Express.js REST API (CommonJS, Node.js)
- `client/` — Vue 3 SPA (ESM, Vite) — currently in early scaffolding stage

## Development Commands

### Server
```bash
cd server
npm run dev       # Start with nodemon (auto-reload)
npm start         # Start with node (production)
npm run seed      # Wipe and re-seed the database with test data
```

### Client
```bash
cd client
npm run dev       # Vite dev server
npm run build     # Production build
npm run preview   # Preview production build
```

## Environment Setup

Create `server/.env` with:
```
MONGODB_URI=
PORT=5000
CLIENT_URL=http://localhost:5173
JWT_SECRET=
JWT_EXPIRES_IN=15m
JWT_REFRESH_SECRET=
JWT_REFRESH_EXPIRES_IN=7d
```

## Architecture

### Server (`server/src/`)

Standard MVC layout:
- `config/database.js` — Mongoose connection
- `models/` — Mongoose schemas: `User`, `MembershipPlan`, `Subscription`, `Class`, `Booking`, `Attendance`, `ProgressRecord`
- `controllers/` — Route handler logic (one file per domain)
- `routes/` — Express routers mounted in `index.js`
- `middleware/auth.js` — `protect` (JWT verify) and `authorize(...roles)` (RBAC) middleware

All routes are prefixed `/api/`. The entry point is `server/index.js` (not `server.js` — the `package.json` `start` script references `server.js` but the actual file is `index.js`; use `node index.js` or `npm run dev`).

### Auth Flow

- Login/register return both a short-lived `token` (JWT) and a `refreshToken`
- Refresh tokens are stored hashed on the User document
- Each user has a unique `qrToken` (random 32-byte hex) used for QR code check-in
- `password` and `refreshToken` fields are excluded from queries by default (`select: false`)

### Data Model Relationships

```
User (admin | coach | athlete)
  └─ Subscription → MembershipPlan
  └─ Booking → Class
  └─ Attendance (check-in via QR or manual)
  └─ ProgressRecord
Class → User (coach)
```

### Client (`client/src/`)

Vue 3 with Composition API (`<script setup>`). Dependencies installed but not yet wired up:
- **Pinia** for state management
- **vue-router v5** for routing
- **axios** for HTTP
- **Tailwind CSS v4** (via `@tailwindcss/vite` plugin)
- **html5-qrcode** + **qrcode** for QR scanning/generation
- **lucide-vue-next** for icons

## Seed Data Credentials

After running `npm run seed` in `server/`:

| Role    | Email                 | Password     |
|---------|-----------------------|--------------|
| admin   | admin@gym.com         | Admin1234!   |
| coach   | coach.bjj@gym.com     | Coach1234!   |
| coach   | coach.mt@gym.com      | Coach1234!   |
| athlete | athlete1@gym.com      | Athlete1234! |
| athlete | athlete2@gym.com      | Athlete1234! |
