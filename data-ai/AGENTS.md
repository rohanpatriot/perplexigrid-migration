# Repository Guidelines

## Project Structure & Module Ownership
Next.js 15 App Router lives in `app/`, expanding into `(auth)` for Google sign-in, `(dashboard)` for project and widget canvases, and API routes for AI, projects, widgets, data sources, and uploads. AI UX sits in `components/ai-elements/` (chat, canvas, reasoning panels); shared shadcn primitives remain in `components/ui/`. Put reusable hooks in `hooks/`, cross-feature helpers in `lib/`, static media in `public/`, and always prefer the `@/*` alias.

## Build, Test, and Development Commands
Install once with `pnpm install`. Use `pnpm dev` for Turbopack HMR, `pnpm build` before deployments, and `pnpm start` to serve `.next`. Run `pnpm lint` frequently—the `next/core-web-vitals` + `next/typescript` flat config is the current CI gate.

## Coding Style & Patterns
Write strict TypeScript; components are typed React function components with two-space indentation. Compose UI with shadcn primitives plus Tailwind utilities, sharing helpers via `cn` in `lib/utils.ts`. Load heavy visuals (ECharts, XY Flow) lazily and respect dark/light theming. Persist widget layout and chat state through server actions or API routes returning Zod-validated payloads. Name components in PascalCase, utilities in camelCase.

## Feature Expectations & Widget System
Every change should reinforce the final product: AI-assisted dashboards with 20+ widget types, Perplexity Sonar modes (f1, r1, r2, l1), Google Cloud storage, and export + sharing flows. Keep the grid responsive, context menus available, and writes immediate. Validate AI output before rendering and fall back cleanly on failure.

## Testing & Quality Gates
Introduce Vitest or Playwright as features solidify and expose them with `pnpm test`. Co-locate unit specs as `*.test.ts(x)` beside source and place higher-level flows in `tests/`. Until CI exists, report manual checks (lint, critical journeys) in each PR.

## Commit & Pull Request Guidelines
Use short, imperative commits scoped to one concern (e.g., `Add widget persistence API`), referencing requirements or tickets when possible. PRs should summarize impact areas (AI, widgets, exports), attach visuals for UI updates, and list completed checks (`pnpm lint`, `pnpm test` as available).

## Environment & Secrets
Store Google Cloud, Perplexity, and auth credentials in `.env.local` and keep them out of version control. Document new variables in PRs until a shared template lands. Prefer server-side handlers for third-party calls and purge cloud assets when data sources are deleted.
