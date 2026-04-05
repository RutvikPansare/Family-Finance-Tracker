# Workspace

## Overview

pnpm workspace monorepo using TypeScript. Each package manages its own dependencies.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM (api-server), Prisma ORM (kutumb)
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- `pnpm --filter @workspace/api-server run dev` — run API server locally

## Artifacts

### Ghar Kharcha (`artifacts/ghar-kharcha`)
- **Type**: Expo mobile app
- **Purpose**: Family expense tracker for joint Indian households
- **Persistence**: AsyncStorage (device-local)
- **Port**: 18386 (Expo dev server)
- **Features**: Add expenses, category breakdown, history, household members

### Kutumb (`artifacts/kutumb`)
- **Type**: Next.js 15 full-stack web app (custom — not a standard artifact type)
- **Purpose**: Family expense tracker web app with database persistence
- **Stack**: Next.js 15 App Router + Tailwind CSS v4 + Prisma ORM + PostgreSQL
- **Port**: 3000
- **Workflow**: `artifacts/kutumb: Next.js`
- **Prisma commands**:
  - `pnpm --filter @workspace/kutumb exec prisma db push --schema=./prisma/schema.prisma` — push schema
  - `pnpm --filter @workspace/kutumb exec tsx prisma/seed.ts` — seed data
- **Schema**: Family → Member → Expense (with ExpenseType enum) + Contribution
- **Seed**: Sharma Family with 4 members (Rajesh, Sunita, Amit, Priya), 7 expenses, 4 contributions

See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details.
