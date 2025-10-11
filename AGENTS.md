# Agent Operating Guide

## Mission and Scope
- Deliver the Next.js 15 rebuild of PerplexiGrid inside `data-ai/`, matching every capability of the original app while modernizing the stack.
- Use this monorepo as a migration workspace: `data-ai/` is the future product, `perplexigrid/` is the canonical reference, and `.kiro/` provides binding specs.
- Keep documentation, code, and infrastructure changes synchronized—every feature migration should update the relevant `.kiro/specs` notes or in-app docs.

## Active Workstreams
- **data-ai (Next.js rebuild)**: App Router structure in `app/`, shadcn/ui primitives in `components/ui/`, AI surfaces in `components/ai-elements/`, shared logic in `hooks/` and `lib/`. Focus on AI-assisted dashboards, Google Cloud services, and Vercel AI SDK APIs.
- **perplexigrid (legacy reference)**: Original Vite + Material-UI implementation. Treat `client/src` and `server/supabase` as the behavioral source of truth when porting features, especially widget interactions, exports, and data-source flows.
- **.kiro knowledge base**: Steering docs describe product goals, architecture, UI standards, and API conventions. Specs under `.kiro/specs/perplexigrid-migration/` enumerate requirements, tasks, and design decisions—review before altering behavior.

## How We Work Day to Day
- Bootstrap the Next.js app with `pnpm install`, then use `pnpm dev` (Turbopack), `pnpm build`, and `pnpm start`. Database helpers live behind `pnpm db:migrate`, `pnpm db:reset`, and `pnpm db:studio`.
- Maintain the legacy reference with `npm install`, `npm run dev`, `npm run build`, and Supabase CLI commands (`supabase start`, `supabase db reset`, `supabase functions serve`) when verifying parity.
- Prefer the `@/*` alias for imports, TypeScript-first patterns, and co-located tests named `*.test.ts(x)`. Heavy visualizations (ECharts, XY Flow) should be dynamically imported to protect performance.
- Keep env secrets outside git (`.env.local`, Supabase `.env`) and document any new variables in PRs until templates exist.

## Implementation Guardrails
- Reproduce the requirements in `.kiro/specs/perplexigrid-migration/requirements.md`: AI chat-driven widget creation, 21+ widget types, Google-authenticated projects, Google Cloud Storage uploads, robust export/share flows, and responsive performance targets.
- Follow the architectural guidance in `.kiro/steering/structure.md` and `.kiro/steering/tech.md`: server actions for AI calls, Zod validation for payloads, Prisma for Cloud SQL access, and shadcn/ui for UI consistency.
- Validate AI output before mutating state, surface graceful fallbacks, and keep widget persistence instant (drag/drop, edits, deletes). Any change to business rules must include updated docs or steering references.
- For exports, sharing, and data-source lifecycle, mirror the logic in the legacy app until replacement stories explicitly say otherwise.

## Quality Gates
- Run `pnpm lint` on every change; add `pnpm exec vitest` coverage as tests land. When Playwright or other end-to-end checks exist, list them in PRs.
- Document manual verification (critical dashboard journeys, auth, uploads, exports) in PR descriptions until automation improves.
- Ensure API routes return structured errors per `.kiro/steering/api-standards.md` (status, message, timestamp) and log unexpected failures with enough context for cloud observability.

## Collaboration Workflow
- Use short, imperative commit messages scoped to a single concern (e.g. `Implement widget drag persistence`). Reference requirement IDs or spec sections when applicable.
- Pull requests should call out impacted areas (AI, widgets, storage, exports), enumerate validation steps, and attach UI screenshots or recordings when UX changes.
- Sync knowledge: if behavior or APIs shift, update `.kiro` docs or create follow-up tasks in `.kiro/specs/perplexigrid-migration/tasks.md`.

## Quick References
- `.kiro/steering/product.md` – product narrative and UX goals
- `.kiro/steering/ui-component-guidelines.md` – layout, theming, and component expectations
- `.kiro/steering/api-standards.md` – API conventions and error schema
- `perplexigrid/.kiro/steering/*` – legacy implementation deep dives for widgets, AI flows, exports
- `data-ai/docs/*.md` – app-specific deployment, environment, API route documentation
