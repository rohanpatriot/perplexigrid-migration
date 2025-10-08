# PerplexiGrid Migration - Data AI

This is the modern Next.js 15 reimplementation of PerplexiGrid, an AI-powered analytics platform that enables rapid dashboard creation by combining user data sources with live web search capabilities.

## Project Overview

This project migrates the original PerplexiGrid from React + Vite + Supabase to Next.js 15 + shadcn/ui + Google Cloud services while preserving all core functionality.

### Technology Stack

- **Framework**: Next.js 15 with App Router and Turbopack
- **UI**: shadcn/ui components built on Radix UI primitives
- **Styling**: Tailwind CSS 4 with CSS variables theming
- **Database**: Google Cloud SQL with Prisma ORM ✅
- **AI Integration**: Perplexity Sonar API + Vercel AI SDK
- **Charts**: Apache ECharts with dynamic imports
- **Authentication**: NextAuth.js with Google OAuth

## Database Setup

The database client is configured using Prisma ORM with global instance management:

```typescript
// lib/db.ts
import { PrismaClient } from '@prisma/client'

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined
}

export const prisma = globalForPrisma.prisma ?? new PrismaClient()

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma
```

**Features:**
- Global instance management prevents multiple connections during development
- Serverless-compatible for Next.js deployment
- Ready for Prisma Accelerate/Optimize extensions

## AI Response Validation

The AI integration includes comprehensive validation using Zod schemas:

```typescript
// lib/ai/validation.ts
import { AIResponseSchema, WidgetDataSchema } from '@/lib/ai/validation';

// Validate AI responses with type safety
const validatedResponse = AIResponseSchema.parse(aiResponse);
const validatedWidget = WidgetDataSchema.parse(widgetData);
```

**Supported Widget Types:**
- LineChart, BarChart, PieChart (chart visualizations)
- KPI (key performance indicators)
- Table (tabular data display)
- Text (rich text content)

**Type Safety:**
- Discriminated union ensures compile-time type checking
- Full TypeScript inference with `ValidatedAIResponse` and `ValidatedWidgetData`
- Extensible schema pattern for adding new widget types

## Getting Started

### Prerequisites

- Node.js 18+ 
- Google Cloud SQL PostgreSQL database
- Environment variables configured (see `.env.example`)

### Development

```bash
# Install dependencies
npm install

# Set up environment variables
cp .env.example .env.local
# Edit .env.local with your database connection and API keys

# Generate Prisma client
npx prisma generate

# Run database migrations
npx prisma db push

# Start development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to see the application.

## Project Structure

```
data-ai/
├── app/                    # Next.js App Router
├── components/
│   ├── ui/                # shadcn/ui components
│   └── ai-elements/       # AI-specific components
├── lib/
│   ├── db.ts             # Prisma client setup ✅
│   ├── ai/
│   │   └── validation.ts # AI response validation schemas ✅
│   └── repositories/     # Data access layer
│       └── base.ts       # Base repository class ✅
├── hooks/                # Custom React hooks
└── public/               # Static assets
```

## Implementation Status

- [x] **Database Client**: Prisma client with global instance management
- [x] **Repository Layer**: BaseRepository abstract class with error handling and validation utilities
- [x] **AI Validation**: Comprehensive Zod schemas for type-safe AI response validation
- [ ] **Authentication**: NextAuth.js with Google OAuth
- [ ] **AI Integration**: Perplexity Sonar API integration
- [ ] **Widget System**: 21+ widget types with Apache ECharts
- [ ] **Dashboard Grid**: Drag-and-drop layout with React Grid Layout
- [ ] **File Upload**: Google Cloud Storage integration

## Documentation

- **Specifications**: See `.kiro/specs/perplexigrid-migration/`
- **Architecture**: See `.kiro/steering/` for implementation guidance
- **Original Codebase**: Reference `perplexigrid/` for feature parity

## Related Resources

- [Next.js Documentation](https://nextjs.org/docs)
- [shadcn/ui Components](https://ui.shadcn.com)
- [Prisma Documentation](https://prisma.io/docs)
- [Perplexity API](https://docs.perplexity.ai)
