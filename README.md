# Event Management System

A full-stack event management platform for planning events, managing customers, tracking inventory, allocating equipment, and building quotations.

## Features

- **Dashboard** — KPIs, recent events, and open quotations
- **Events** — Status pipeline (Enquiry → Quoted → Confirmed → In Progress → Completed)
- **Inventory** — Stock tracking with date-based availability
- **Customers** — CRM-style customer records
- **Quotations** — Line-item quotes with PDF export

## Tech Stack

- Next.js 14 (App Router)
- PostgreSQL (Neon) + Drizzle ORM
- NextAuth v5
- Tailwind CSS

## Getting Started

```bash
npm install
cp .env.example .env.local
# Add your DATABASE_URL to .env.local
npm run db:push
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Demo Mode

Authentication is disabled by default for demos. Set in `.env.local`:

```
DISABLE_AUTH="true"
```

Visitors go straight to the dashboard with no login. To re-enable auth, set `DISABLE_AUTH="false"` and run `npm run db:seed` to create an admin user.

## Deploy on Vercel

1. Push to GitHub and import the repo in Vercel
2. Set environment variables:
   - `DATABASE_URL` — your Neon connection string
   - `AUTH_SECRET` — `openssl rand -base64 32`
   - `DISABLE_AUTH` — `"true"` for demo, `"false"` for production
   - `NEXTAUTH_URL` — your deployment URL

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start dev server |
| `npm run build` | Production build |
| `npm run db:push` | Push schema to database |
| `npm run db:seed` | Seed admin user (when auth enabled) |
