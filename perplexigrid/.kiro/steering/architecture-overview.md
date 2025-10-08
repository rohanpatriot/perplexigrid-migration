---
inclusion: always
---

# PerplexiGrid Architecture Overview

## System Architecture

PerplexiGrid follows a modern three-tier architecture with AI-first design principles:

### Frontend Tier

- **React 19.0.0** with TypeScript for type-safe development
- **Material-UI 7.1.0** for consistent design system and theming
- **ECharts 5.6.0** for 25+ widget types and data visualizations
- **React Grid Layout 1.5.1** for interactive dashboard management

### Backend Tier

- **Supabase** as Backend-as-a-Service platform
- **PostgreSQL 17** with Row Level Security for data isolation
- **Edge Functions** with Deno runtime for AI integration
- **Real-time subscriptions** for collaborative features

### AI Integration Tier

- **Perplexity Sonar Pro API** for natural language processing
- **Four operational modes** (f1, l1, r1, r2) for different use cases
- **Dynamic prompt engineering** with context management 
- **Structured JSON generation** for dashboard widgets

## Key Design Principles

1. **AI-First Interface**: Natural language as primary interaction method
2. **Component-Based Architecture**: Modular React components with clear separation
3. **Type Safety**: Full TypeScript coverage across all layers
4. **Real-time Collaboration**: WebSocket-based live updates and sharing
5. **Responsive Design**: Mobile-first approach with Material-UI breakpoints
6. **Performance Optimization**: Code splitting, caching, and efficient rendering

## Project Structure

```
perplexigrid/
├── client/                 # React frontend application
│   ├── src/
│   │   ├── app/           # Feature modules (auth, dashboard, projects)
│   │   ├── shared/        # Shared components and utilities
│   │   ├── theme/         # Material-UI theme configuration
│   │   └── types/         # TypeScript type definitions
├── server/                # Supabase backend configuration
│   └── supabase/
│       ├── functions/     # Edge functions for AI integration
│       ├── migrations/    # Database schema migrations
│       └── config.toml    # Supabase configuration
└── .kiro/                 # Kiro IDE configuration and steering
    ├── specs/             # Feature specifications and tasks
    └── steering/          # Architecture and development guidelines
        ├── frontend-architecture.md
        ├── backend-architecture.md
        ├── ai-integration.md
        ├── frontend-conventions.md
        └── backend-conventions.md
```

## Architecture Guidelines

For detailed architectural guidance, refer to the steering documents:

- **Frontend Architecture**: #[[file:.kiro/steering/frontend-architecture.md]]
- **Backend Architecture**: #[[file:.kiro/steering/backend-architecture.md]]
- **AI Integration**: #[[file:.kiro/steering/ai-integration.md]]
- **Frontend Conventions**: #[[file:.kiro/steering/frontend-conventions.md]]
- **Backend Conventions**: #[[file:.kiro/steering/backend-conventions.md]]

## Technology Stack Reference

- **Frontend Package**: #[[file:client/package.json]]
- **Backend Configuration**: #[[file:server/supabase/config.toml]]
- **Database Migrations**: #[[file:server/supabase/migrations/]]
- **AI Service**: #[[file:server/supabase/functions/_shared/perplexityService.ts]]
- **Widget System**: #[[file:client/src/app/dashboard/components/widgets/util/WidgetUtil.ts]]
