---
title: UI Component Guidelines
inclusion: fileMatch
fileMatchPattern:
  - "app/**/*.{tsx,ts}"
  - "components/**/*.{tsx,ts}"
description: Design system and component composition standards for the PerplexiGrid Next.js rebuild.
tags:
  - ui
  - design
  - frontend
---

# Design Principles

- **Own the source** – shadcn/ui and AI Elements are copy-and-own assets. Do not import from external packages; keep components under `components/ui` or `components/ai-elements`.
- **Accessible by default** – leverage Radix primitives and ensure focus states, ARIA attributes, and keyboard navigation are preserved.
- **Composable over configurable** – compose base primitives (e.g., `Card`, `Dialog`, `Sheet`) to build domain experiences rather than adding prop explosions.
- **Responsive first** – dashboards must respond down to 360px width. Use Tailwind breakpoints (`sm`, `md`, `lg`) consistently.
- **Dark/light parity** – `next-themes` drives color schemes; always test both modes.

## Component Directory Expectations

| Directory | Purpose | Notes |
|-----------|---------|-------|
| `components/ui` | shadcn primitives and shared UI utilities | Keep exports minimal; document variants in component files. |
| `components/ai-elements` | AI streaming surfaces, error recovery, prompt helpers | Ensure each component degrades gracefully when AI is unavailable. |
| `components/auth` | Auth-specific UI (buttons, forms, state banners) | Keep flows async-safe and SSR friendly. |
| `components/chat` | Chat panel, input, message timeline | Refer to `.kiro/steering/chat-experience-playbook.md` for behavior. |
| `components/dashboard` | Dashboard chrome (grid controls, export/share modals) | Break large components into presentational + logic segments when possible. |
| `components/data-sources` | Data source lists, dialogs, and upload controls | Use `react-hook-form` + Zod for validation-heavy dialogs. |
| `components/layout` | Header, sidebar, layout scaffolding | Compose with providers; keep responsive state here, not in pages. |
| `components/projects` | Project list/detail UI | Reuse shadcn primitives and maintain empty-states. |
| `components/providers` | Client-side providers (theme, tooltip, sonner) | Initialize once in `app/layout.tsx`. |
| `components/widgets` | Widget renderers, wrappers, and registry helpers | Follow `.kiro/steering/widgets-playbook.md` when adding new widgets. |

Use barrel files sparingly—prefer explicit imports for clarity.

## Styling & Theming

- Tailwind CSS 4 is configured with design tokens in `tailwind.config.ts`. Extend using semantic tokens (`primary`, `muted`) instead of hex literals.
- CSS variables (`--background`, `--foreground`, etc.) live in `app/globals.css`. Update both light and dark scopes when introducing new colors.
- Animations rely on `tailwindcss-animate`. Keep durations ≤300ms for responsiveness.
- Respect motion-reduced environments by checking `@media (prefers-reduced-motion: reduce)`.

## Layout Patterns

- **Dashboard Layout** – `components/layout/dashboard-layout.tsx` orchestrates header, sidebar, and main grid. Keep layout logic separate from data fetching.
- **Grid Content** – use `DashboardGrid` for positioning; widgets should not manage their own absolute positioning.
- **Modals & Sheets** – prefer Radix `Dialog` and `Sheet`. Ensure `portal` usage matches Next.js streaming requirements.

## Form & Control Standards

- Use `react-hook-form` + Zod for complex forms (e.g., data source modals).
- Buttons adopt variants defined in `components/ui/button.tsx`. Extend via `variant` prop rather than bespoke classes.
- For selects, toggles, comboboxes, rely on shadcn recipes. Maintain consistent spacing (Tailwind `space-y-*`, `gap-*`).

## AI Experience Components

- Chat transcripts should stream tokens smoothly; ensure skeleton loaders indicate AI progress.
- The prompt bar must support keyboard shortcuts (`⌘+Enter` submit) and multi-line input.
- Error surfaces live in `components/ai-elements/error-recovery.tsx`; reuse rather than duplicating error UI.
- Provide tooltips or guidance when referencing widgets or data sources from AI.

## Testing & Review

- Snapshot critical components with React Testing Library when markup stability is required (e.g., header, chat bubbles).
- Use Playwright to validate responsive breakpoints for dashboard layout and chat panel interactions.
- Lint with `pnpm lint` before submission; Tailwind class ordering is enforced via built-in plugin.

## References

- `.kiro/steering/chat-experience-playbook.md` – conversational UI requirements.
- `.kiro/steering/widgets-playbook.md` – widget anatomy and rendering expectations.
- `.kiro/specs/perplexigrid-migration/design.md` – design system decisions and future expansions.
- `perplexigrid/client/src/app/dashboard/components/**` – legacy implementations for parity review.
