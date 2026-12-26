# PrepCBT — JAMB UTME CBT Simulator

A full-featured Computer-Based Test (CBT) simulator for Nigerian students preparing for JAMB UTME examinations.

## Features

- **17 JAMB Subjects** — Use of English (226 questions plus 14 passages), Mathematics, Physics, Chemistry, Biology, Literature in English, Government, Economics, Geography, Agricultural Science, Civic Education, CRS, Islamic Studies, Commerce, Financial Accounting, Marketing, Office Practice
- **JAMB-style English paper** — Comprehension and cloze passages, lexis and structure, and oral forms
- **JAMB scoring** — Each subject marked out of 100, for a total of 400
- **Timed Exam** — 120-minute countdown matching real JAMB format
- **Keyboard Shortcuts** — A/B/C/D to answer, Arrow keys / N/P to navigate
- **AI Tutor** — Post-exam explanations powered by OpenAI
- **Leaderboard** — Public ranking of top students
- **Accounts** — Email and password sign-in; admins can issue a temporary password
- **Admin Dashboard** — Monitor student progress and attempt history

## Tech Stack

- **Frontend**: React 18 + TypeScript + Tailwind CSS + Shadcn UI
- **Backend**: Express.js + Node.js
- **Database**: PostgreSQL with Drizzle ORM
- **State**: Zustand
- **AI**: OpenAI API

## Deployment

Domain: prepcbt.com.ng. Hosted on [Render](https://render.com) — see `render.yaml` for configuration. The database is a free [Neon](https://neon.com) Postgres; its connection string goes in `DATABASE_URL`.

## Environment Variables

Copy `.env.example` to `.env` and fill in your values:

```
DATABASE_URL=postgresql://...
SESSION_SECRET=...
ADMIN_USERNAME=admin
ADMIN_PASSWORD=...   # admin login is disabled if this is empty
OPENAI_API_KEY=...
```

## Local Development

```bash
npm install
npm run dev
```

## Database Setup

```bash
npm run db:push
```
