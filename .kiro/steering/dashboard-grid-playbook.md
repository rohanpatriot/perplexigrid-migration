---
title: Dashboard Grid Playbook
inclusion: fileMatch
fileMatchPattern: "components/dashboard/**/*"
description: Guidelines for widget layout, drag-and-drop persistence, and responsive behavior.
tags:
  - dashboard
  - layout
  - widgets
---

# Component Overview

`components/dashboard/dashboard-grid.tsx` is built on **React Grid Layout** (RGL) and coordinates widget placement, resizing, and persistence. It must mirror the legacy PerplexiGrid experience while embracing modern React patterns.

## Grid Configuration

- **Breakpoints**: `{ lg: 1200, md: 996, sm: 768, xs: 480, xxs: 0 }`
- **Columns**: `{ lg: 12, md: 10, sm: 6, xs: 4, xxs: 2 }`
- **Default widget size**: 4×3 grid units unless overridden by widget constraints.
- **Compaction**: Vertical (`compactType="vertical"`); set to `null` when preserving absolute positions.
- **Resize Handles**: Enabled for desktop; disabled for mobile breakpoints (<768px).

## Widget Integration Flow

1. **Normalization** – `getWidgetSizeConstraints(widget)` returns min/max width & height; enforce before rendering.
2. **Rendering** – `WidgetFactory` resolves the appropriate widget component and handles lazy-loading heavy charts.
3. **Lifecycle** – `onLayoutChange` should debounce and persist to the `WidgetRepository.updatePositions()` API.
4. **Readonly Mode** – When rendering shared dashboards, disable drag/resize and remove action menus.

## Persistence Rules

- Persist layout updates after every drag/resize event.
- Include `projectId`, `widgetId`, `x`, `y`, `w`, `h` in payloads.
- Invalidate AI caches after layout changes (`AIResponseCache.invalidateOnWidgetChange`).
- Ensure optimistic UI matches persisted data; reconcile with server response when it returns.

## Accessibility & UX

- Provide `role="grid"` and descriptive `aria-label`.
- Maintain focus outlines when users interact via keyboard.
- On smaller screens, stack widgets vertically and hide drag handles.
- Show skeleton placeholders while data loads; avoid layout shift.

## Testing & Monitoring

- Unit: ensure layout transforms respect size constraints.
- Integration: Playwright tests for drag/drop, resizing, and persistence.
- Performance: Monitor large dashboards (20+ widgets) for layout thrash; memoize `ResponsiveGridLayout`.

## References

- `.kiro/steering/widgets-playbook.md` – Widget schemas and rendering expectations.
- `.kiro/steering/structure.md` – Component layering and directory standards.
- `.kiro/specs/perplexigrid-migration/requirements.md` – Requirement 3 (Widget System) and Requirement 7 (Performance).
- `perplexigrid/client/src/app/dashboard/components/layout/DashboardGrid.tsx` – Legacy behavior reference.
