# WARP.md

This file provides guidance to WARP (warp.dev) when working with code in this repository.

## Project Overview

This is **PerplexiGrid Migration Project** - a migration from React + Vite + Supabase to Next.js 15 + shadcn/ui + Google Cloud services. The primary codebase is in the `data-ai/` directory, which is an AI-powered analytics platform that enables rapid dashboard creation by combining user data sources with live web search capabilities using the Perplexity Sonar API.

## Repository Structure

```
/
├── data-ai/           # Next.js 15 modern implementation (primary workspace)
├── perplexigrid/      # Original React + Vite implementation (reference only)
├── .codex/           # Code reviews and documentation
└── .kiro/            # Kiro IDE configuration and specs
```

**Always work in the `data-ai/` directory** - the root README.md is for the overall migration project.

## Essential Development Commands

### Package Management (User prefers pnpm)

```bash
cd data-ai
pnpm install              # Install dependencies
```

### Development & Build

```bash
pnpm dev                  # Start development server with Turbopack
pnpm build               # Build for production with Turbopack  
pnpm start               # Start production server
pnpm lint                # Run ESLint (next/core-web-vitals + typescript config)
```

### Database Operations

```bash
pnpm db:generate         # Generate Prisma client
pnpm db:push             # Push schema changes to database
pnpm db:migrate          # Run database migrations
pnpm db:studio           # Open Prisma Studio
pnpm db:reset            # Reset database with migrations
```

### Docker & Setup

```bash
pnpm docker:dev          # Start postgres + redis containers
pnpm docker:down         # Stop docker containers
pnpm setup:dev           # Run development setup script
pnpm deploy              # Run deployment script
```

### Single Test Commands

```bash
# Testing framework: Vitest (configured in vitest.config.ts)
# Test files: *.test.ts(x) co-located with source
```

## Architecture Overview

### Technology Stack

- **Framework**: Next.js 15 with App Router and Turbopack
- **UI**: shadcn/ui components built on Radix UI primitives
- **Styling**: Tailwind CSS 4 with CSS variables theming
- **Database**: Google Cloud SQL PostgreSQL with Prisma ORM
- **AI Integration**: Perplexity Sonar API (f1, r1, r2, l1 modes) + Vercel AI SDK
- **Charts**: Apache ECharts with dynamic imports
- **Authentication**: NextAuth.js with Google OAuth
- **File Storage**: Google Cloud Storage
- **Runtime**: Leverages React 19 features

### Code Organization

```
data-ai/
├── app/                    # Next.js App Router
│   ├── (auth)/            # Google sign-in routes  
│   ├── (dashboard)/       # Project and widget canvases
│   └── api/               # API routes (AI, projects, widgets, data sources, uploads)
├── components/
│   ├── ui/                # shadcn/ui primitives 
│   ├── ai-elements/       # AI UX components (chat, canvas, reasoning panels)
│   ├── auth/              # Authentication components
│   └── providers/         # React providers
├── lib/
│   ├── db.ts              # Prisma client with global instance management
│   ├── ai/                # AI service layer (Perplexity, Gemini, validation)
│   ├── repositories/      # Data access layer with BaseRepository pattern
│   ├── auth.ts            # NextAuth configuration
│   └── api-response.ts    # Standardized API response utilities
├── hooks/                 # Custom React hooks
├── prisma/
│   └── schema.prisma      # Database schema
└── scripts/               # Setup and deployment scripts
```

### Database Schema (Prisma)

Core entities:
- **User**: NextAuth.js user with Google OAuth
- **Project**: Container for widgets, data sources, and chat messages
- **Widget**: 21+ widget types (charts, KPIs, tables, text) with JSON data and grid positions
- **DataSource**: File uploads or URL links, can be added by AI
- **Message**: Chat history between user and AI
- **ProjectShare**: Sharing functionality with tokens and permissions

### AI System Architecture

- **Validation Layer**: Zod schemas for type-safe AI response validation (`lib/ai/validation.ts`)
- **Service Layer**: Perplexity Sonar API integration with mode support (f1, r1, r2, l1)
- **Widget Types**: LineChart, BarChart, PieChart, KPI, Table, Text with discriminated unions
- **Repository Pattern**: BaseRepository class with error handling and validation utilities

### API Routes Structure

All API routes use standardized error handling via `lib/api-response.ts`:
- **Projects**: CRUD, sharing with tokens/permissions  
- **Widgets**: CRUD, bulk position updates for drag-and-drop
- **Data Sources**: Link-based sources and file uploads to Google Cloud Storage
- **Messages**: Chat history management
- **Upload**: File validation, Google Cloud Storage integration
- **Shared Access**: Public access to shared projects via tokens

## Development Guidelines

### Migration Context
This project maintains **feature parity** with the original PerplexiGrid implementation. Always reference the `perplexigrid/` directory for feature specifications and user experience patterns when implementing new features.

### Code Style
- **TypeScript**: Strict typing, components are typed React function components
- **Indentation**: Two spaces
- **UI Composition**: shadcn primitives + Tailwind utilities via `cn()` helper in `lib/utils.ts`
- **Loading Strategy**: Lazy load heavy visuals (ECharts, XY Flow) 
- **Theming**: Respect dark/light mode support
- **State Management**: Server actions or API routes returning Zod-validated payloads

### Component Naming
- **Components**: PascalCase
- **Utilities**: camelCase  
- **Paths**: Use `@/*` alias for imports

### Widget System Requirements
- Support 20+ widget types with live data integration
- Responsive grid layout with context menus
- Immediate writes and graceful fallbacks on AI failure
- Always validate AI output before rendering

### Environment Setup
Store credentials in `.env.local`:
- Google Cloud (SQL, Storage)
- Perplexity API keys  
- NextAuth secrets

## Testing Notes

- **Framework**: Vitest configured in `vitest.config.ts`
- **Location**: Co-locate unit specs as `*.test.ts(x)` beside source
- **Integration**: Place higher-level flows in `tests/` directory
- **CI Gate**: `pnpm lint` is the current quality gate

## Import Patterns

```typescript
// Preferred import structure
import { prisma } from '@/lib/db'
import { ValidationSchema } from '@/lib/ai/validation'
import { Button } from '@/components/ui/button'
import { ChatPanel } from '@/components/ai-elements/panel'
```

## Key Files for Understanding

- `data-ai/AGENTS.md` - Detailed coding guidelines and patterns
- `data-ai/package.json` - All available scripts and dependencies  
- `data-ai/lib/db.ts` - Database client setup
- `data-ai/lib/ai/validation.ts` - AI response validation schemas
- `data-ai/lib/repositories/base.ts` - Repository pattern implementation
- `data-ai/prisma/schema.prisma` - Complete database schema
- `data-ai/docs/API_ROUTES.md` - Comprehensive API documentation

## Reference Implementation

The original PerplexiGrid code in `perplexigrid/` serves as the reference for:
- Feature specifications and user workflows
- Widget type implementations and data structures  
- AI interaction patterns
- Dashboard layout and grid functionality

Always maintain consistency with the original user experience while leveraging modern Next.js 15 and React 19 patterns.