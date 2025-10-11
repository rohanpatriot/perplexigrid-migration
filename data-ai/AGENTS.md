# data-ai Agent Playbook

## Objective
- Rebuild PerplexiGrid inside Next.js 15 while preserving every workflow from the legacy app—AI chat, widget orchestration, data management, exports, and sharing.
- Pair shadcn/ui, Tailwind, and dynamic imports to deliver responsive dashboards that meet the performance and UX targets in `.kiro/specs/perplexigrid-migration/requirements.md`.
- Treat Google Cloud (Auth, SQL, Storage) and Perplexity Sonar modes as first-class dependencies; no feature is “done” until parity with the original system is demonstrated.

## Architecture Snapshot
- **App Router (`app/`)**: `(auth)` for Google OAuth, `(dashboard)` for projects, shared views, and server components, plus colocated API routes (`app/api/*`) handling AI, projects, widgets, data sources, uploads.
- **Components**:
  - `components/ai-elements/` – chat surface, reasoning stream, artifact canvas.
  - `components/ui/` – shadcn primitives; extend via generators and keep exports barrelled.
- **State & Logic**: hooks in `hooks/`, cross-feature utilities in `lib/` (include `api-response`, `utils`, AI adapters, Prisma clients).
- **Styling & Assets**: Tailwind config via `globals.css`, `components.json`, static media under `public/`.
- **Data Layer**: Prisma schema in `prisma/schema.prisma`, migrations under `prisma/migrations`, Google Cloud SQL as the target database.

## Feature Pillars
- **AI Co-pilot**: Use Vercel AI SDK with Perplexity Sonar f1/r1/r2/l1 flows. Validate every AI payload with Zod before mutating widgets or chat history; provide resilient fallbacks when responses are incomplete or invalid.
- **Widget System**: Support the 21+ widget catalog with responsive drag/drop, context menus, and dark/light awareness. Persist layout mutations immediately via server actions or API routes, and mirror the behavior in the legacy `WidgetFactory`.
- **Projects & Auth**: Enforce Google sign-in with NextAuth, protect routes via middleware, and scope data by `projectId`/`userId`. Sharing endpoints must produce read-only experiences that disable editing.
- **Data Sources**: Upload files to Google Cloud Storage with metadata, manage external URLs, label AI-discovered sources, and clean up storage when a source is deleted.
- **Exports & Sharing**: Produce branded PDF/PNG exports, single-widget PNG snapshots, and shareable tokens. Handle failure paths with actionable errors per `.kiro/steering/api-standards.md`.

## Development Workflow
- Install dependencies with `pnpm install`; run locally via `pnpm dev`, build with `pnpm build`, and serve production with `pnpm start`.
- Database helpers: `pnpm db:migrate`, `pnpm db:reset`, `pnpm db:studio`. Keep Prisma schema changes atomic and reversible.
- Use the `@/*` import alias, two-space indentation, and strict TypeScript everywhere. Strongly type server actions and API responses.
- Add new env vars to `.env.local`, document them in `docs/ENVIRONMENT_SETUP.md`, and avoid leaking secrets to the client without the `NEXT_PUBLIC_` prefix.

## Coding Standards
- Compose UI from shadcn primitives plus Tailwind utilities (`cn` helper). When building new widgets, isolate shared logic into utilities and keep component props strongly typed.
- Dynamically import heavy dependencies (ECharts, XY Flow) and guard client-only code behind `use client`.
- Centralize API error handling with `createSuccessResponse`/`createErrorResponse` helpers and throw `APIError` for business validation.
- Follow directory conventions from `.kiro/steering/structure.md`; avoid mixing client/server logic in the same module.

## Testing, Observability, and QA
- Co-locate unit tests as `*.test.ts(x)` and wire them into `pnpm test` (Vitest). As end-to-end flows appear, house them in `tests/` (Playwright).
- Record manual verification in PRs until automated coverage exists: login, AI prompts, widget CRUD, data-source uploads, export/share flows.
- Log unexpected errors with actionable metadata for future cloud observability; surface user-facing errors that match the contract in `.kiro/steering/api-standards.md`.

## Collaboration & Documentation
- Keep commits small and imperative (`Add widget drag persistence`). Reference requirement IDs or steering sections when appropriate.
- Update `docs/*.md` or `.kiro/specs` when behavior, APIs, or setup instructions change. The docs-sync hook assumes parity between code and written guidance.
- Attach UI screenshots or clips to PRs touching visual flows (chat, canvas, widgets) and list all validation commands executed (`pnpm lint`, tests, manual paths).

## Reference Links
- `.kiro/specs/perplexigrid-migration/design.md` – full technical blueprint.
- `.kiro/steering/ui-component-guidelines.md` – layout, theming, component expectations.
- `docs/API_DATA_SOURCES_MESSAGES.md`, `docs/API_ROUTES.md`, `docs/ENVIRONMENT_SETUP.md` – app-specific references.
