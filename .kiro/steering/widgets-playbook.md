---
title: Widgets Playbook
inclusion: fileMatch
fileMatchPattern:
  - "components/dashboard/**/*"
  - "lib/widgets/**/*"
description: Canonical widget taxonomy, data contracts, and rendering guidance for the PerplexiGrid rebuild.
tags:
  - widgets
  - visualization
  - frontend
---

# Widget Taxonomy

Widgets are grouped into four categories. Each must be represented in `lib/widgets/types.ts` and have renderers inside `components/dashboard/widgets/**`.

| Category              | Widgets                                                                   | Notes                                                      |
| --------------------- | ------------------------------------------------------------------------- | ---------------------------------------------------------- |
| **Charts – Core**     | LineChart, BarChart, PieChart, AreaChart, PlotChart                       | Default go-to for time series and categorical comparisons. |
| **Charts – Advanced** | Histogram, ScatterPlot, BoxPlot, HeatMap, WordCloud, BubbleChart, Treemap | Often require heavier ECharts configs—load lazily.         |
| **Metrics**           | KPI, StatsCard, Progress, Gauge                                           | Present high-level KPIs and trend indicators.              |
| **Display**           | Table, Text, SmallText, Image, Timeline, Map                              | Provide narrative, detailed data, or geographic context.   |

**Current Status**: All 22 widget types have complete Zod validation schemas in `lib/ai/validation.ts`.

Additions must update:

- `WidgetTypeMap` and discriminated unions.
- Zod schemas in `lib/ai/validation.ts`.
- Widget registry (`lib/widgets/registry.ts`).
- Renderer component and optional edit modal.

## Data Contracts

- All widgets extend `BaseWidgetData` with a required `title: string`.
- Use discriminated unions to ensure type-specific data is enforced at compile time:

```typescript
export type WidgetType = keyof WidgetTypeMap;
export type WidgetDefinition<K extends WidgetType> = {
  type: K;
  data: WidgetTypeMap[K];
};
```

## Rendering Flow

1. **AI Response → Validation** – `AIResponseProcessor` validates payloads with Zod.
2. **Normalization** – `lib/widgets/transforms.ts` converts raw data into renderer-friendly structures (e.g., ensures numeric arrays).
3. **Registry Lookup** – `lib/widgets/registry.ts` maps widget type to render component.
4. **Grid Placement** – `DashboardGrid` consumes normalized widgets with position metadata.

## Implementation Guidelines

- **Dynamic Imports** – Load heavy chart widgets using `next/dynamic` to protect bundle size.
- **Memoization** – Use `React.memo` or `useMemo` for expensive chart option calculations.
- **Accessibility** – Provide descriptive labels/aria text, especially for KPI and text widgets.
- **Responsive Behavior** – Charts must reflow; metrics should stack vertically on narrow widths.
- **Error Boundaries** – Wrap widget renders with error boundaries and fallback messaging.

## Persistence Expectations

- Widgets are persisted via `WidgetRepository`; ensure each widget carries `position`, `size`, and type data.
- Drag-and-drop updates use bulk position APIs—do not mutate state only in the client.
- Widget deletions should cascade to remove associated cache entries (`AIResponseCache.invalidateOnWidgetChange`).

## Testing

- **Unit** – Validate widget transforms and option builders, especially for statistical charts.
- **AI Validation** – All 22 widget schemas are covered in `lib/ai/validation.ts` with comprehensive Zod validation.
- **Visual** – Use Storybook or Chromatic (future) to maintain visual regression coverage.
- **Integration** – Confirm widgets hydrate correctly in the dashboard grid after AI responses and manual edits.

## References

- `.kiro/steering/ai-integration-playbook.md` – AI mode prompts and validation pipeline.
- `.kiro/steering/dashboard-grid-playbook.md` – Grid layout and persistence behaviors.
- `perplexigrid/client/src/app/dashboard/components/widgets/**` – Legacy implementations for parity.
- `.kiro/specs/perplexigrid-migration/requirements.md` – Requirement 3 (Widget System).
