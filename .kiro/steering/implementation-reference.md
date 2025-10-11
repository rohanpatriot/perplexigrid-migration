---
title: Migration Implementation Reference
inclusion: always
description: Roadmap for mapping legacy PerplexiGrid behavior into the Next.js 15 rebuild.
tags:
  - migration
  - reference
  - parity
---

# Purpose

Use this guide whenever implementing or reviewing migration stories. It links authoritative steering docs, legacy source locations, and recommended workflows to ensure parity.

**CRITICAL**: All task implementation must begin with Context-7 MCP research to look up current documentation and best practices. This ensures code follows official patterns and avoids deprecated approaches.

## Core References

| Area           | Legacy Source                                                     | Modern Steering                                         |
| -------------- | ----------------------------------------------------------------- | ------------------------------------------------------- |
| Architecture   | `perplexigrid/.kiro/steering/architecture-overview.md`            | `.kiro/steering/tech.md`, `.kiro/steering/structure.md` |
| Widgets        | `perplexigrid/.kiro/steering/widget-system-documentation.md`      | `.kiro/steering/widgets-playbook.md`                    |
| AI             | `perplexigrid/.kiro/steering/ai-integration.md`                   | `.kiro/steering/ai-integration-playbook.md`             |
| Dashboard Grid | `perplexigrid/.kiro/steering/interactive-features-grid-layout.md` | `.kiro/steering/dashboard-grid-playbook.md`             |
| Chat UX        | `perplexigrid/.kiro/steering/context-conversation-management.md`  | `.kiro/steering/chat-experience-playbook.md`            |
| API Contracts  | `perplexigrid/.kiro/steering/internal-api-documentation.md`       | `.kiro/steering/api-standards.md`                       |
| Database       | `perplexigrid/.kiro/steering/database-schema-documentation.md`    | Prisma repositories in `lib/repositories/**`            |

## Legacy Source Map

- **Frontend widgets** – `perplexigrid/client/src/app/dashboard/components/widgets/**`
- **Dashboard grid** – `perplexigrid/client/src/app/dashboard/components/layout/DashboardGrid.tsx`
- **Chat** – `perplexigrid/client/src/app/dashboard/components/chat/**`
- **Data sources** – `perplexigrid/client/src/app/dashboard/components/dataSources/**`
- **AI service** – `perplexigrid/server/supabase/functions/_shared/perplexityService.ts`
- **Authentication flows** – `perplexigrid/client/src/app/auth/**`
- **Exports** – `perplexigrid/client/src/app/dashboard/components/export/**`

## Migration Workflow

1. **Research** – **REQUIRED**: Use Context-7 MCP to look up documentation and best practices before starting any task:

   - Query relevant libraries/frameworks being used (Next.js, Prisma, shadcn/ui, etc.)
   - Research specific patterns or APIs you'll be implementing
   - Look up error handling and testing approaches
   - Document findings and create implementation plan

2. **Study** – Read relevant steering docs, inspect legacy implementation, note edge cases and user flows.

3. **Plan** – Map Material-UI components to shadcn/ui, Supabase calls to Prisma/Next API routes, and ensure schema alignment.

   - Create detailed implementation checklist
   - Identify potential gotchas from Context-7 research
   - Plan testing approach

4. **Implement** – Follow established patterns; reuse repositories, response helpers, and widgets registry.

   - **During implementation**: Continue using Context-7 MCP to verify code follows documentation and best practices
   - Reference Context-7 findings when making architectural decisions
   - Validate API usage against official documentation

5. **Validate** – Compare against legacy behavior (functional, visual, performance). Document deviations in specs/tasks.

## Task Planning with Context-7 MCP

### Step 1: Research Phase (Before Writing Code)

For each task, create a research plan using Context-7 MCP:

1. **Identify Technologies**: List all libraries, frameworks, and APIs the task will use
2. **Query Documentation**: Look up current best practices for each technology
3. **Research Patterns**: Find recommended implementation patterns
4. **Check Compatibility**: Verify version compatibility and breaking changes
5. **Plan Architecture**: Design approach based on research findings

### Step 2: Implementation Validation (During Coding)

Use Context-7 MCP throughout implementation to:

- Validate API usage against official docs
- Check for security best practices
- Verify error handling patterns
- Confirm testing approaches
- Review performance considerations

### Example Research Workflow

```typescript
// Before implementing AI fallback (Task 3.2/3.3):
// 1. Query: "Vercel AI SDK error handling and fallback patterns"
// 2. Query: "@ai-sdk/google-vertex configuration and usage"
// 3. Query: "Next.js API route streaming response patterns"
// 4. Plan implementation based on findings
// 5. During coding: Query specific APIs as needed
```

## Translation Patterns

### Components

```typescript
// Legacy (MUI)
import { Card, CardContent, Typography } from "@mui/material";

// Modern (shadcn/ui)
import { Card, CardContent, CardTitle } from "@/components/ui/card";
```

### Data Access

```typescript
// Legacy (Supabase)
const { data, error } = await supabase.from("widgets").select("*");

// Modern (Prisma)
const widgets = await WidgetRepository.findByProjectId(projectId);
```

### AI Calls

```typescript
// Legacy
await supabase.functions.invoke("call-perplexity", { body: payload });

// Modern
await fetch(`/api/ai/sonar/${mode}`, {
  method: "POST",
  body: JSON.stringify(payload),
});
```

## Parity Expectations

- Maintain identical API contracts and schema shapes unless specs approve changes.
- Preserve UX patterns (drag & drop feel, chat messaging cadence, export flows).
- Error messaging must remain consistent; update docs/specs if business logic evolves.
- Performance should meet or exceed legacy timings (see `.kiro/specs/perplexigrid-migration/requirements.md`).

## Testing Guidance

- **Functional** – Reuse legacy test scenarios; ensure widgets, exports, and AI flows behave identically.
- **Visual** – Compare key screens across breakpoints; confirm light/dark parity.
- **Performance** – Measure dashboard load, AI response latency, and export times.

## Context-7 MCP Usage Guidelines

### Pre-Implementation Research (MANDATORY)

Before starting any task, use Context-7 MCP to research:

```bash
# Example queries for different task types
- "Next.js 15 App Router server actions best practices"
- "Prisma repository pattern with error handling"
- "shadcn/ui component customization patterns"
- "Vercel AI SDK streaming with error handling"
- "Apache ECharts React integration patterns"
```

### During Implementation

Continue using Context-7 MCP to:

- Verify API usage: "How to properly configure Vertex AI with @ai-sdk/google-vertex"
- Check error patterns: "Next.js API route error handling best practices"
- Validate approaches: "React Server Components data fetching patterns"
- Research edge cases: "Prisma transaction rollback scenarios"

### Documentation Requirements

For each task, document in PR/commit messages:

- Context-7 queries used and key findings
- How research influenced implementation decisions
- Any deviations from documented best practices and why

## When in Doubt

1. **First**: Query Context-7 MCP for official documentation and best practices
2. Check `.kiro/specs/perplexigrid-migration/tasks.md` for the latest migration checklist
3. Reference legacy steering docs for edge-case clarification
4. Escalate ambiguities in specs or create follow-up tasks in `.kiro/specs/perplexigrid-migration/future.md`
