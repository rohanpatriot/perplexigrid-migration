---
inclusion: always
---

# Implementation Reference Guide

## Overview

When implementing the PerplexiGrid migration, developers must reference the original codebase and steering documentation to ensure feature parity and maintain the same user experience. This guide provides a roadmap for using the existing PerplexiGrid resources effectively.

## Essential Reference Materials

### Steering Documentation (`perplexigrid/.kiro/steering/`)

The steering documentation contains comprehensive architectural guidance that must be followed:

- **`architecture-overview.md`**: System architecture and design principles
- **`widget-system-documentation.md`**: Complete widget system with 21+ widget types
- **`ai-integration.md`**: AI service patterns and Perplexity Sonar integration
- **`database-schema-documentation.md`**: Database design with RLS policies
- **`internal-api-documentation.md`**: API contracts and data structures
- **`interactive-features-grid-layout.md`**: Grid layout and drag-and-drop functionality
- **`frontend-architecture.md`**: Component structure and state management
- **`backend-architecture.md`**: Server architecture and performance patterns

### Source Code Reference (`perplexigrid/client/src/` and `perplexigrid/server/supabase/`)

The working codebase provides implementation examples for all features:

#### Frontend Components

- **Widget System**: `client/src/app/dashboard/components/widgets/`

  - Study the widget factory pattern and type-safe rendering
  - Reference individual widget implementations for data structures
  - Understand theming and responsive design patterns

- **Dashboard Grid**: `client/src/app/dashboard/components/layout/DashboardGrid.tsx`

  - Drag-and-drop implementation with React Grid Layout
  - Position persistence and layout management
  - Loading states and error handling

- **AI Chat Interface**: `client/src/app/dashboard/components/chat/`

  - Conversation management and message handling
  - Context building for AI requests
  - Streaming response handling

- **Data Sources**: `client/src/app/dashboard/components/dataSources/`
  - File upload and URL handling
  - Data source management and validation
  - AI-discovered source indicators

#### Backend Services

- **AI Integration**: `server/supabase/functions/_shared/perplexityService.ts`

  - Perplexity Sonar API integration patterns
  - Four operational modes (f1, l1, r1, r2)
  - Response parsing and validation

- **Database Operations**: `client/src/app/api/`
  - CRUD operations for all entities
  - Error handling and validation patterns
  - Authentication and authorization

## Implementation Workflow

### 1. Study Phase

Before implementing any feature:

- Read the relevant steering documentation thoroughly
- Examine the existing source code implementation
- Understand the data structures and API contracts
- Note any Material-UI specific patterns that need translation

### 2. Planning Phase

- Map Material-UI components to shadcn/ui equivalents
- Identify Supabase services that need Google Cloud replacements
- Plan the component structure following Next.js 15 patterns
- Ensure TypeScript interfaces match the original data structures

### 3. Implementation Phase

- Follow the established patterns from the original codebase
- Maintain the same user experience and functionality
- Adapt styling from Material-UI to shadcn/ui + Tailwind
- Preserve all API contracts and data structures

### 4. Validation Phase

- Compare functionality with the original implementation
- Ensure all edge cases and error states are handled
- Verify that the user experience remains consistent
- Test with the same data structures and scenarios

## Key Migration Patterns

### Component Translation

```typescript
// Original (Material-UI)
import {
  Card,
  CardContent,
  CardHeader,
  Typography,
  IconButton,
} from "@mui/material";

// New (shadcn/ui)
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
```

### State Management

```typescript
// Original (React Context + Custom Hooks)
const { widgets, loading, refresh } = useWidgets(projectId);

// New (Same pattern with Next.js optimizations)
const { widgets, loading, refresh } = useWidgets(projectId);
// Implementation should maintain the same hook interface
```

### API Structure

```typescript
// Original (Supabase client)
const { data, error } = await supabase.from("widgets").select("*");

// New (Prisma + Next.js API routes)
const widgets = await prisma.widget.findMany();
// Maintain the same data structure in the response
```

## Critical Implementation Notes

### Data Structure Preservation

- Keep all TypeScript interfaces identical to the original
- Maintain the same JSON structures for widget data
- Preserve API response formats for frontend compatibility

### Functionality Parity

- Every feature in the original must be implemented
- User workflows should remain exactly the same
- Error handling and edge cases must be preserved

### Performance Characteristics

- Match or improve upon original performance metrics
- Maintain the same loading states and user feedback
- Preserve the responsive design and mobile experience

## Testing Against Original

### Functional Testing

- Use the same test data and scenarios as the original
- Verify that all user workflows produce identical results
- Test edge cases and error conditions

### Visual Testing

- Compare UI layouts and styling with the original
- Ensure responsive design works across all breakpoints
- Verify that themes and customization options match

### Performance Testing

- Measure loading times and compare with original
- Test with large datasets and complex dashboards
- Verify that export functionality produces similar results

## Common Pitfalls to Avoid

### Don't Reinvent Patterns

- Use the established patterns from the original codebase
- Don't create new abstractions unless absolutely necessary
- Maintain the same component hierarchy and data flow

### Don't Break API Contracts

- Keep the same request/response structures
- Maintain backward compatibility with existing data
- Preserve the same error handling and validation

### Don't Change User Experience

- Keep the same interaction patterns and workflows
- Maintain the same visual hierarchy and layout
- Preserve all keyboard shortcuts and accessibility features

## Reference Checklist

Before implementing any feature, ensure you have:

- [ ] **Used Context-7 MCP to research official documentation** for all frameworks, libraries, and packages planned for the feature
- [ ] **Validated implementation patterns** against official best practices using Context-7 MCP
- [ ] **Resolved any library-specific questions** or edge cases through Context-7 documentation lookup
- [ ] Read the relevant steering documentation
- [ ] Studied the original source code implementation
- [ ] Understood the data structures and API contracts
- [ ] Planned the component translation strategy
- [ ] Identified any Google Cloud service replacements needed
- [ ] Verified the user experience requirements
- [ ] Prepared test scenarios based on the original functionality

### Context-7 MCP Research Requirements

For each technology used in your implementation, use Context-7 MCP to gather:

- **Framework Documentation**: Next.js 15, React 19, TypeScript patterns
- **UI Library Best Practices**: shadcn/ui component usage, theming, accessibility
- **Chart Library Guidance**: Apache ECharts integration, performance optimization
- **AI Integration Patterns**: Vercel AI SDK, AI Elements component composition
- **Database & ORM**: Prisma best practices, Google Cloud SQL integration
- **Authentication**: NextAuth.js configuration, Google OAuth setup
- **Testing Frameworks**: Testing Library patterns, component testing strategies
- **Performance Libraries**: React optimization, lazy loading patterns

### Context-7 MCP Usage Pattern

1. **Before Implementation**: Query Context-7 for the specific library/framework documentation
2. **During Planning**: Cross-reference implementation approach with official patterns
3. **During Development**: Resolve specific API questions through Context-7 lookup
4. **During Review**: Validate final implementation against documented best practices

## Repository Pattern Implementation

The data access layer has been implemented using a repository pattern with a `BaseRepository` abstract class:

### Key Features
- **Consistent Error Handling**: All database operations use standardized error handling and logging
- **Input Validation**: TypeScript assertion functions ensure required parameters are provided
- **Shared Prisma Instance**: Optimized database client usage across all repositories
- **Type Safety**: Full TypeScript support with proper error types and assertions

### Usage Pattern
```typescript
// All repositories extend BaseRepository
export class ProjectRepository extends BaseRepository {
  static async findByUserId(userId: string): Promise<Project[]> {
    try {
      this.validateUserId(userId);
      return await this.prisma.project.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' }
      });
    } catch (error) {
      this.handleError(error, 'Find projects by user ID');
    }
  }
}
```

This reference guide ensures that the migration maintains complete feature parity while leveraging the benefits of the modern technology stack.
