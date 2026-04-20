# ProjectSetupTest

Full-stack application. The primary application lives in `frontend/` (Next.js 14
+ TypeScript + Tailwind + Prisma). An optional Python/FastAPI service is
available in `backend/` but is not required for the Next.js app to run.

## Tech Stack

- **Framework**: Next.js 14 (App Router)
- **Language**: TypeScript (strict mode)
- **Styling**: Tailwind CSS
- **ORM**: Prisma
- **Database**: SQLite (local dev) · Postgres-ready (production)
- **Code Quality**: ESLint, Prettier
- **Optional backend**: Python / FastAPI (in `backend/`)

## Project Structure

```
.
├── frontend/                 # Next.js application (primary)
│   ├── prisma/
│   │   └── schema.prisma     # Database schema (SQLite dev, Postgres prod)
│   ├── src/
│   │   ├── app/              # App Router (pages, layouts, route handlers)
│   │   ├── components/       # Reusable React components
│   │   └── lib/              # Shared utilities (Prisma client, helpers)
│   ├── .env.example
│   ├── next.config.mjs
│   ├── package.json
│   ├── tailwind.config.js
│   └── tsconfig.json
├── backend/                  # Optional Python FastAPI service
├── .gitignore
└── README.md
```

## Prerequisites

- Node.js 18+ and npm
- (Optional) Python 3.8+ if you want to run the FastAPI service

## Setup

### 1. Install dependencies

```bash
cd frontend
npm install
```

`postinstall` automatically runs `prisma generate`.

### 2. Configure environment

```bash
cp .env.example .env
```

The default `DATABASE_URL` points at a local SQLite file (`./dev.db`). For
Postgres, update the value as shown in `.env.example`.

### 3. Initialize the database

```bash
npm run db:push
```

This creates `prisma/dev.db` and syncs the (currently empty) schema. Once
models are added, use `npm run db:migrate` instead to create migration files.

### 4. Start the dev server

```bash
npm run dev
```

The app will be available at <http://localhost:3000>.

## Available Scripts (frontend)

| Command | Description |
| --- | --- |
| `npm run dev` | Start Next.js in development mode |
| `npm run build` | Production build |
| `npm run start` | Start the production server |
| `npm run lint` | Run ESLint |
| `npm run lint:fix` | Fix ESLint issues |
| `npm run format` | Format with Prettier |
| `npm run format:check` | Check Prettier formatting |
| `npm run typecheck` | Run `tsc --noEmit` |
| `npm run db:generate` | Regenerate the Prisma client |
| `npm run db:push` | Push schema to the database (no migration files) |
| `npm run db:migrate` | Create & apply a new migration (dev) |
| `npm run db:studio` | Open Prisma Studio |

## Moving to Postgres

1. Change `provider` in `frontend/prisma/schema.prisma` from `sqlite` to
   `postgresql`.
2. Update `DATABASE_URL` in `.env` to a Postgres connection string.
3. Run `npm run db:migrate -- --name init` to create the initial migration
   against Postgres.

## Optional: Python backend

See `backend/` for a FastAPI service with its own `requirements.txt`. It is
independent of the Next.js app.

## License

MIT
