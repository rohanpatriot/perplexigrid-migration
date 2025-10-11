# PerplexiGrid Migration – Tasks 4‑9 Review

Prepared for the Next.js rebuild in `data-ai/`. Review covers Tasks 4 through 9 in `.kiro/specs/perplexigrid-migration/tasks.md` with cross‑references to Requirements, Design, Steering docs, and Context7 guidance.

## Inputs Consulted
- `.kiro/specs/perplexigrid-migration/tasks.md` (Tasks 4‑9)
- `.kiro/specs/perplexigrid-migration/requirements.md`
- `.kiro/specs/perplexigrid-migration/design.md`
- Steering: `.kiro/steering/widgets-playbook.md`, `dashboard-grid-playbook.md`, `ai-integration-playbook.md`, `api-standards.md`, `tech.md`
- Context7 `/vercel/ai` (`streamText` docs) for streaming best practices

---

## Task 4 – Widget System with Apache ECharts Integration

**Expectation:** 21+ widget types with type-safe factory, dynamic ECharts imports, theming, error boundaries, and parity with the legacy implementation (`requirements.md` §3; `widgets-playbook.md`).

### Highlights
- Dynamic widget registry with lazy imports via `DynamicWidgets` meets the steering requirement for heavy ECharts components (components/widgets/widget-factory.tsx:11‑38, lib/performance/dynamic-imports.ts:52‑108).
- Validation schemas cover all 22 widget types (`lib/ai/validation.ts`) aligning with Task 3.4 remediation notes.

### Findings
1. **Map widget shipped as a placeholder.** `components/widgets/display/map-widget.tsx:11-18` renders “Coming soon…” instead of an interactive map, breaking parity with the Vite reference (`perplexigrid/client/src/app/dashboard/components/widgets/media/MapWidget.tsx`) and failing Requirement 3.1.
2. **Broken barrel exports.** `components/widgets/index.ts:1-38` re-exports `isWidgetTypeSupported`/`getSupportedWidgetTypes`, but those functions are absent in `components/widgets/widget-factory.tsx`, yielding TypeScript export errors under strict mode.
3. **Duplicated repository implementations.** Both `lib/repositories/widget.ts` and `lib/repositories/widgets.ts` define `WidgetRepository` with overlapping but divergent behavior (position-only vs. full layout updates). This duplication complicates maintenance and makes it easy to call the wrong API.

### Recommendations
- Port the functional map widget from the legacy code (or equivalent ECharts geo integration) to satisfy Requirement 3.1 and `widgets-playbook.md`.
- Remove or implement the missing helpers exported from `components/widgets/index.ts` to keep the barrel consistent.
- Consolidate the two `WidgetRepository` classes (or explicitly deprecate one) to avoid subtle parity regressions during future tasks (e.g., Task 4.6 testing, Task 6 layout persistence).

---

## Task 5 – Critical Bug Fixes & AI System Stabilization

**Expectation:** Reliable Perplexity+Gemini fallback, validated AI responses, bounded history, and graceful error handling (`requirements.md` §2; `ai-integration-playbook.md`).

### Highlights
- `AIService.streamWithFallback` implements Perplexity→Gemini failover and invokes `AIResponseHandler.processAndPersist`, matching the streaming blueprint in the steering doc and Context7 guidance that `streamText` returns a live stream to pipe via `toUIMessageStreamResponse`.
- Bounded history (`MessageRepository.findByProjectId`) now respects Prisma’s `take` parameter.

### Findings
1. **Mode selection deviates from spec.** The chat hook hard-codes `api: /api/ai/sonar/${projectId ? "r1" : "f1"}` (`hooks/use-messages.ts:23-63`), so established projects never hit `f1` for first-generation dashboards. Requirements §2.1 and the AI playbook expect `f1` for initial prompts and `r1` for follow-ups.
2. **`onError` callback contract mismatch.** `AIStreamOptions` defines `onError?: (error: Error) => void` (`lib/ai/service.ts:14-25`), yet the route passes `onError: ({ error }) => …` (`app/api/ai/sonar/[mode]/route.ts:176-251`). With `strict` mode enabled, this destructuring relies on implicit `any`, and downstream handlers assume `.name` exists on the object. Align with the Vercel AI SDK signature (`streamText` doc: `onError({ error })`) by adjusting the option type.

### Recommendations
- Promote a mode parameter through `useMessages` so the first user request for an existing project uses `f1`, aligning with `.kiro/specs/perplexigrid-migration/design.md` prompts and the steering playbook.
- Update `AIStreamOptions` to accept `{ error: Error }` (or wrap the callback) so route handlers and analytics receive the real exception without leaning on implicit `any`.

---

## Task 6 – Dashboard Grid Layout with Drag-and-Drop

**Expectation:** React Grid Layout with persistence, responsive breakpoints, and readonly/drag controls (`requirements.md` §1, §6; `dashboard-grid-playbook.md`).

### Highlights
- `DashboardGrid` honors steering-specified breakpoints/columns and disables drag/resize in readonly mode (`components/dashboard/dashboard-grid.tsx:28-125`).
- `useWidgetPositions` handles debounced persistence to `/api/projects/[id]/widgets/positions` with unload safeguards (`hooks/use-widget-positions.ts:1-160`).

### Findings
1. **Grid instantiated without required props.** `app/(dashboard)/dashboard/[projectId]/page.tsx:158-165` renders `<DashboardGrid widgets={…} …/>`, omitting the mandatory `projectId` and `initialWidgets` props. This breaks the persistence hook and should fail type-checking.
2. **Stale layout persistence path.** `useWidgets.updateWidgetLayout` targets `/api/projects/${projectId}/widgets/layout` (`hooks/use-widgets.ts:52-79`), but no such route exists; the intended endpoint is `/widgets/positions`. Consequently, `handleLayoutChange` in the dashboard page calls a dead API.

### Recommendations
- Pass `projectId` and `initialWidgets` from `useWidgets` into `DashboardGrid` (per playbook’s “Normalization → Rendering → Persistence” flow). Convert the hook to emit `WidgetConfig[]` so the grid can bootstrap correctly.
- Replace the `/widgets/layout` call with the working `/widgets/positions` PATCH (or remove the redundant hook and rely solely on `useWidgetPositions`) to deliver the “instant persistence” requirement.

---

## Task 7 – UI Construction with shadcn/ui Components

**Expectation:** Complete dashboard shell (projects, chat, data sources, sharing/export UI) conforming to `.kiro/steering/ui-component-guidelines.md`.

### Highlights
- Project list, dialogs, and primary layout follow shadcn/ui patterns and responsive breakpoints (components/projects/*.tsx, components/layout/*.tsx).
- Chat panel integrates `useMessages` and AI Elements, with streaming UI states.

### Findings
1. **Share flow UI stubbed.** The dashboard header’s Share button is still `TODO` (`app/(dashboard)/dashboard/[projectId]/page.tsx:70-74`), leaving Task 7.1/Requirement 6.3 incomplete despite the presence of back-end share routes.
2. **Widget cards lack context actions required by `widgets-playbook.md`.** While `WidgetWrapper` provides an action menu, `DashboardGrid` doesn’t wire edit/delete/reference handlers yet (handlers log TODOs at page lines 54-68), so Task 4.1 + Task 7 integration remains unfinished on the client.

### Recommendations
- Hook the Share button into `/api/projects/[id]/share` (and regenerate route) so users can manage tokens directly from the UI, fulfilling Requirement 6.3.
- Implement widget edit/delete/reference flows (or remove the TODO handlers until Task 4.6/Task 7.6 tests land) to match the legacy experience.

---

## Task 8 – File Upload & Google Cloud Storage Integration

**Expectation:** Secure uploads with validation, deduplication, metadata management, and cleanup (`requirements.md` §5; `tech.md` guidance on Cloud Storage).

### Highlights
- Comprehensive validation and quota checks precede uploads (`app/api/upload/route.ts:80-221`), and `CloudStorageService.validateFileContent` inspects magic numbers for basic security.
- Cleanup utilities exist in `lib/file-management/cleanup.ts`.

### Findings
1. **Duplicate detection is ineffective.** `existsByPath` expects the stored Cloud Storage path (e.g., `userId/projectId/timestamp_filename`), yet `/api/upload` checks `DataSourceRepository.existsByPath(projectId, sanitizedFileName)` (`app/api/upload/route.ts:134-144`). Consequently, identical uploads pass the check because the persisted `path` includes the prefix and timestamp.
2. **Generated unique filename unused.** `CloudStorageService.generateUniqueFilename` is invoked but discarded; `uploadFile` re-generates its own path (`app/api/upload/route.ts:162-174`, `lib/storage/google-cloud.ts:39-42`), making the de-duplication logic harder to reason about.

### Recommendations
- Compare against the same storage key you will persist (e.g., `await existsByPath(projectId, generatedPath)`) or track original names separately to warn on duplicate logical uploads.
- Either pass the generated key into `uploadFile` or drop the unused helper to reduce confusion.

---

## Task 9 – Developer Experience (Documentation & Testing)

**Observation:** `.kiro/specs/perplexigrid-migration/tasks.md` currently has no Task 9 section, so completion status is unclear. Requirements §9 still mandate documentation, consistent typing, and test coverage (notably Tasks 4.6, 5.5, 6.5, 7.6, 8.4 flagged with “*”). Recommend updating the task list to reflect the intended DX milestones and ensuring TypeScript strict mode is honored (the errors noted above suggest unchecked builds).

---

## Summary of Critical Risks
1. **Widget/UI parity gaps:** Map widget placeholder, unimplemented widget actions, and share UI stubs break parity with the legacy app (Tasks 4 & 7).
2. **Layout persistence failures:** Missing props and dead API calls prevent drag-and-drop persistence required by Task 6.
3. **AI mode handling:** Incorrect mode selection plus `onError` typing undermines the Task 5 streaming contract and Requirements §2.x.
4. **File upload deduplication:** Logical duplicates slip through, risking storage bloat and unexpected business behavior (Task 8).

Addressing these items will align the rebuild with the steering playbooks and the requirements captured in `.kiro/specs/perplexigrid-migration/requirements.md`.

---

## Next Steps
1. Fix the highlighted defects (Map widget, DashboardGrid props, upload duplication, AI mode selection, share UI) and re-run `pnpm lint` to confirm strict TypeScript compliance.
2. Update `.kiro/specs/perplexigrid-migration/tasks.md` to reintroduce Task 9 milestones (DX/testing) and reflect any remaining TODOs.
3. Add targeted tests once features stabilize (e.g., widget factory unit test for each type, API tests for `/api/upload`, streaming integration tests).
