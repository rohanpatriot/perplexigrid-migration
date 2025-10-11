---
title: Project Structure
inclusion: always
description: Canonical repository map, naming conventions, and architectural layering for the PerplexiGrid rebuild.
tags:
  - structure
  - architecture
  - conventions
---

# Repository Layout

```
/
├── data-ai/             # Next.js 15 rebuild (primary target)
├── perplexigrid/        # Legacy Vite + Supabase reference implementation
└── .kiro/               # Steering documents, specs, hooks
```

Use the legacy project for behavior parity and API contract confirmation; implement all net-new work in `data-ai/`.

## `data-ai/` Topology

```
data-ai/
├── app/                         # App Router entrypoints
│   ├── (dashboard)/             # Dashboard routes and layout shell
│   ├── (auth)/                  # Auth-only routes (sign-in, callbacks)
│   ├── api/                     # Server actions & API routes
│   ├── test-widgets/            # Fixture routes for widget QA/regression
│   ├── layout.tsx               # Root layout
│   └── globals.css              # Global styles & Tailwind tokens
├── components/
│   ├── ai-elements/             # AI output surfaces (stream viewer, error recovery)
│   ├── auth/                    # Auth-specific UI elements
│   ├── chat/                    # Chat shell, input, transcript
│   ├── dashboard/               # Grid, widget chrome, export dialogs
│   ├── data-sources/            # Upload & link management
│   ├── layout/                  # Header, sidebar, and layout scaffolding
│   ├── projects/                # Project list/detail UI
│   ├── providers/               # Client-side providers (theme, tooltip, etc.)
│   ├── ui/                      # shadcn/ui primitives
│   └── widgets/                 # Widget renderers and wrappers
├── hooks/                       # Co-located React hooks (client)
├── lib/                         # Shared logic (db, repositories, ai, utils)
├── public/                      # Static assets
├── prisma/                      # Schema & migrations (future work)
├── components.json              # shadcn registry
├── next.config.ts               # Next.js configuration
├── tailwind.config.ts           # Tailwind setup
└── tsconfig.json                # TypeScript configuration (paths, strict mode)
```

### Layering Rules

- **Routes (`app/`)** aggregate data and orchestrate server actions.
- **Components** are segmented by domain (`dashboard`, `chat`, `data-sources`); primitives live in `components/ui`.
- **Hooks** encapsulate client-side state and API consumption.
- **Libraries (`lib/`)** hold server-side logic, repositories, request validators, API response helpers, and AI orchestration.

## Naming & Imports

| Concern                | Convention                                    | Example |
|-----------------------|-----------------------------------------------|---------|
| React components      | `PascalCase.tsx`                              | `DashboardGrid.tsx` |
| Hooks / utilities     | `camelCase.ts`                                | `useDashboardExport.ts` |
| Directories           | `kebab-case` or domain-driven names           | `data-sources/`, `ai-elements/` |
| Assets                | `kebab-case.ext`                              | `logo-dark.svg` |
| API routes            | `kebab-case` (segments) + `[param]` for dyn   | `app/api/projects/[id]/route.ts` |

Use absolute imports with the `@/*` alias:

```typescript
import { Button } from "@/components/ui/button";
import { ProjectRepository } from "@/lib/repositories/project";
```

Avoid relative path traversal beyond sibling directories.

## State & Data Patterns

- **Props down, events up** for component communication.
- **Custom hooks** manage feature-specific client logic and remote data fetching.
- **Context providers** used sparingly for cross-cutting concerns (theme, auth session).
- **Server components** preferred for data loading when UI impact is minimal.

## Configuration & Environment

- **Environment variables**: place secrets in `.env.local`; use `NEXT_PUBLIC_` prefix for client-exposed values.
- **Tailwind** tokens live in `tailwind.config.ts`; `globals.css` defines semantic utilities.
- **shadcn/ui** components are registered via `components.json`; avoid editing generated primitives directly.

## Widget Architecture Snapshot

```
lib/widgets/
├── types.ts              # Discriminated unions & type guards
├── registry.ts           # Widget factory map
├── constants.ts          # Size constraints, defaults
└── transforms.ts         # Normalization helpers (AI → renderable data)
```

Widgets follow the pipeline: AI response → validation (`lib/ai/validation.ts`) → normalization → rendering inside `components/dashboard/widgets/**`.

## Parity Reference (`perplexigrid/`)

```
perplexigrid/
├── client/src/app/       # Dashboard, widgets, chat (React + Vite)
├── client/src/shared/    # Shared UI components
├── server/supabase/      # Edge functions and config
└── .kiro/steering/       # Legacy steering docs
```

Consult these files when migration ambiguity arises—behavioral truth always resides in the legacy implementation until replacement specs state otherwise.

## Cross-References

- `.kiro/steering/tech.md` – technology decisions and toolchain.
- `.kiro/steering/api-standards.md` – server response envelopes, validation rules, and error codes.
- `.kiro/steering/widgets-playbook.md` – widget taxonomy and rendering requirements.
- `.kiro/specs/perplexigrid-migration/design.md` – architectural rationale and future structural adjustments.
