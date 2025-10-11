---
title: Technology Stack
inclusion: always
description: Authoritative reference for platforms, libraries, and tooling used across the PerplexiGrid migration.
tags:
  - architecture
  - technology
  - stack
---

# Technology Stack Overview

The PerplexiGrid migration maintains a dual-track workspace: the modernized Next.js 15 application in `data-ai/` and the legacy Vite + Supabase implementation preserved in `perplexigrid/`. Steering and specs assume both projects stay available for parity checks and regression analysis.

## Primary Stack — `data-ai/` (Next.js 15)

### Core Platform

- **Next.js 15 App Router** with Server Actions, streaming, and Turbopack.
- **React 19** running in strict mode; use server components when ergonomically sound.
- **TypeScript 5.x** in strict mode with `@/*` path aliases and incremental builds.

### UI & Visualization

- **shadcn/ui** (Radix primitives + Tailwind CSS 4) as the baseline component library.
- **Lucide React** icons and `next-themes` for automatic color scheme handling.
- **Apache ECharts** dynamically imported for all chart widgets; heavy visualizations must be lazy-loaded.
- **@xyflow/react** for future node-based canvases (keep payloads modular).
- **React Syntax Highlighter** for AI-generated code artifacts and exports.

### AI & Validation

- **Vercel AI SDK (`ai`)** driving streaming (`streamText`) and client hooks (`useChat`).
- **Perplexity Sonar** as the primary completion provider.
- **Vertex AI Gemini Flash 2.5** fallback via `@ai-sdk/google-vertex`.
- **Zod** schemas in `lib/ai/validation.ts` cover all 22 widget types; keep schemas in sync with `.kiro/steering/widgets-playbook.md` as new widgets ship.
- **AIResponseHandler** in `lib/ai/response-handler.ts` validates, persists, and logs streaming output—reuse it from routes or services instead of duplicating persistence logic.
- **Rate limiting & monitoring** through `lib/rate-limit.ts` and `lib/monitoring.ts` with metrics hooks.

### Data & Backend Services

- **Google Cloud SQL (PostgreSQL)** accessed through Prisma; `lib/db.ts` implements the global singleton pattern.
- **Repository layer** (`lib/repositories/**`) centralizes data access, error management, and domain rules.
- **Google Cloud Storage** for uploads with signed URL workflows (`lib/storage/google-cloud.ts`).
- **Next.js API routes** in `app/api/**` returning standardized envelopes from `lib/api-response.ts`.

### Auth & Security

- **NextAuth.js** with the Google OAuth provider and session callbacks for project scoping.
- **JWT session tokens** by default; expand with refresh logic if future requirements demand.
- **Structured errors** conforming to `.kiro/steering/api-standards.md` (status, message, timestamp).
- **Request validation** via `lib/request-validation.ts` helper suite.

### Developer Tooling

- **pnpm** for package management (`pnpm install`, `pnpm dev`, `pnpm build`, `pnpm lint`).
- **ESLint 9** with Next.js + TypeScript configs; Prettier optional but recommended.
- **Vitest** and Playwright suites as test coverage matures (see specs for gatekeeping rules).
- **Context-7 MCP** queries are required before tackling new tasks—log references in PR notes.

## Legacy Stack — `perplexigrid/`

### Client (React + Vite)

- **React 19 + Vite 6** with React Router 7 for navigation.
- **Material UI 7**, Emotion, and Tailwind CSS 4 for styling.
- **Apache ECharts 5.6**, `echarts-wordcloud`, and **React Grid Layout** powering widgets.
- **Supabase Auth** client helpers and conversation management patterns.

### Server (Supabase)

- **Supabase Edge Functions** (Deno) for Perplexity orchestration and AI prompts.
- **PostgreSQL** with Row Level Security, stored procedures, and migrations.
- **Supabase storage buckets** for uploaded assets.

### Export Utilities

- **html2canvas**, **jsPDF**, and **nanoid** for legacy PNG/PDF rendering.

Use the legacy project as behavioral truth when verifying parity, error messaging, and UX micro-interactions.

## Shared Cloud Dependencies

| Capability           | Service / Library                     | Guidance |
|----------------------|---------------------------------------|----------|
| Observability        | Google Cloud Logging & Metrics        | Surface metrics via `lib/monitoring.ts` and label by feature. |
| File Storage         | Google Cloud Storage                  | Use signed URL helpers; ensure deletions cascade. |
| Secrets              | `.env.local`, `supabase/.env`         | Never commit secrets; document additions in specs until templates exist. |
| Background Jobs      | Cron / Cloud Tasks (future)           | Track in `.kiro/specs/perplexigrid-migration/future.md`. |

## Command Reference

### Modern App (`data-ai/`)

```bash
pnpm install
pnpm dev             # Next.js dev server with Turbopack
pnpm lint
pnpm exec vitest     # once test suites land
pnpm build && pnpm start
```

### Legacy Client & Supabase

```bash
cd perplexigrid/client && npm install && npm run dev
cd perplexigrid/server && supabase start
supabase db reset
supabase functions serve
```

Run Supabase locally whenever behavior questions surface—its implementation remains the benchmark.

## Decision Guardrails

- Prefer **server actions** and `fetch` revalidation over ad-hoc client mutations.
- All inputs must be validated with **Zod** or helpers before persistence or AI invocation.
- **AI cache keys** must incorporate project + widget/data-source fingerprints (`lib/ai/cache.ts`).
- **Dynamic imports** are required for heavy charts and large UI bundles.
- Reuse **shadcn/ui** primitives and Tailwind tokens; avoid custom design systems.
- Export flows must go through `lib/export/**` abstractions to keep parity with the legacy project.

## References & Cross-Links

- `.kiro/steering/structure.md` – file system layout, naming, and import conventions.
- `.kiro/steering/api-standards.md` – response helpers, status codes, and validation flows.
- `.kiro/steering/ai-integration-playbook.md` – streaming patterns and provider guidance.
- `.kiro/steering/widgets-playbook.md` – widget taxonomy and rendering rules.
- `.kiro/specs/perplexigrid-migration/design.md` – architectural decisions backing this stack.
