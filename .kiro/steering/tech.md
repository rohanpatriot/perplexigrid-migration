# Technology Stack

## Data-AI Project (Next.js 15 - Modern Implementation)

### Core Framework

- **Next.js 15** with App Router and Turbopack for development
- **React 19** with modern hooks and concurrent features
- **TypeScript 5** for full type safety

### UI Framework & Styling

- **shadcn/ui** components built on Radix UI primitives
- **Tailwind CSS 4** for utility-first styling
- **Lucide React** for consistent iconography
- **next-themes** for dark/light mode support

### Data Visualization

- **Apache ECharts** with dynamic imports for chart components (consistent with PerplexiGrid)
- **@xyflow/react** for node-based visualizations
- **React Syntax Highlighter** for code display

### AI Integration

- **ai** package for Vercel AI SDK integration
- **Perplexity Sonar API** for natural language processing and web search
- **Gemini Flash 2.5** for switching to normal chat
- **zod** for schema validation of AI responses

### Backend & Database

- **Google Cloud SQL** with PostgreSQL
- **Prisma ORM** for database management ✅ *Client configured in `lib/db.ts`*
- **Google Cloud Storage** for file uploads
- **Google Cloud Functions** for serverless API endpoints

### Authentication

- **Google OAuth** via Next.js Auth or similar
- **JWT** for session management

### Development Tools

- **ESLint 9** with Next.js configuration
- **TypeScript** strict mode enabled
- **Turbopack** for fast development builds

## PerplexiGrid (Original - React + Vite)

### Core Framework

- **React 19** with Vite 6 build system
- **TypeScript 5.7** for type safety
- **React Router DOM 7** for client-side routing

### UI Framework

- **Material-UI 7** (MUI) for component library
- **Emotion** for CSS-in-JS styling
- **Tailwind CSS 4** for utility classes
- **Motion 12** for animations

### Data Visualization

- **Apache ECharts 5.6** with echarts-for-react
- **echarts-wordcloud** for word cloud widgets
- **React Grid Layout** for drag-and-drop dashboard

### Backend

- **Supabase** for database and authentication
- **Supabase Edge Functions** (Deno runtime)
- **PostgreSQL** with Row Level Security

### Export & Utilities

- **html2canvas** for screenshot generation
- **jsPDF** for PDF exports
- **nanoid** for unique ID generation

## Common Development Commands

### Data-AI (Next.js)

```bash
# Development
npm run dev          # Start dev server with Turbopack
npm run build        # Production build with Turbopack
npm run start        # Start production server
npm run lint         # Run ESLint

# Package management
npm install          # Install dependencies
```

### PerplexiGrid Client

```bash
# Development
npm run dev          # Start Vite dev server
npm run build        # TypeScript compile + Vite build
npm run preview      # Preview production build
npm run lint         # Run ESLint

# Package management
npm install          # Install dependencies
```

### PerplexiGrid Server (Supabase)

```bash
# Local development
supabase start       # Start local Supabase stack
supabase stop        # Stop local services
supabase db reset    # Reset database with migrations
supabase functions serve  # Serve edge functions locally

# Deployment
supabase db push     # Push schema changes
supabase functions deploy  # Deploy edge functions
```

## API Integration Patterns

### Perplexity Sonar API Modes

- **f1**: Full-featured dashboard generation with web search
- **r1**: Context-aware dashboard updates
- **r2**: Focused widget refinement
- **l1**: Lightweight embedded mode for performance

### Response Validation

- **Comprehensive Zod Schemas**: All AI responses validated using schemas in `lib/ai/validation.ts`
- **Widget Type Safety**: Discriminated union schemas ensure type-safe widget data validation
- **Supported Widget Types**: LineChart, BarChart, PieChart, KPI, Table, Text with extensible schema pattern
- **AI Response Structure**: Validates message content, widget arrays, source URLs, and API mode
- **TypeScript Integration**: Full type inference with `ValidatedAIResponse` and `ValidatedWidgetData` types
- **Error Recovery**: Implement fallback UI for invalid or missing data
- **Schema Evolution**: Extensible pattern allows adding new widget types without breaking changes

## Development Process Requirements

### Context-7 MCP Integration

- **MANDATORY**: Before implementing any task, use Context-7 MCP to pull in proper documentation and best practices
- Query Context-7 for framework-specific guidance (Next.js, Apache ECharts, shadcn/ui, etc.)
- Validate implementation patterns against official documentation
- Use Context-7 to resolve library-specific questions and edge cases

### Implementation Workflow

1. **Research Phase**: Use Context-7 MCP to gather relevant documentation
2. **Planning Phase**: Review best practices and implementation patterns
3. **Development Phase**: Follow documented patterns and conventions
4. **Validation Phase**: Cross-reference implementation with official docs

## Database Client Setup

### Prisma Client Configuration

The database client is configured in `data-ai/lib/db.ts` following Next.js best practices:

```typescript
import { PrismaClient } from '@prisma/client'

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined
}

export const prisma = globalForPrisma.prisma ?? new PrismaClient()

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma
```

**Key Features:**
- **Global Instance Management**: Prevents multiple Prisma Client instances during development hot reloading
- **Production Optimization**: Creates new instances in production for optimal performance
- **Serverless Compatible**: Works seamlessly with Next.js serverless functions
- **Extension Ready**: Can be easily extended with Prisma Accelerate or Optimize

**Usage Pattern:**
```typescript
import { prisma } from '@/lib/db'

// Use in API routes, server components, or server actions
const users = await prisma.user.findMany()
```

### Repository Pattern Implementation

The data access layer follows a repository pattern with a base class providing common utilities:

```typescript
// lib/repositories/base.ts - Base repository class ✅
export abstract class BaseRepository {
  protected static prisma = prisma;

  protected static handleError(error: unknown, operation: string): never {
    console.error(`Database error during ${operation}:`, error);
    
    if (error instanceof Error) {
      throw new Error(`${operation} failed: ${error.message}`);
    }
    
    throw new Error(`${operation} failed: Unknown error`);
  }

  protected static validateUserId(userId: string | undefined): asserts userId is string {
    if (!userId) {
      throw new Error('User ID is required for this operation');
    }
  }

  protected static validateProjectId(projectId: string | undefined): asserts projectId is string {
    if (!projectId) {
      throw new Error('Project ID is required for this operation');
    }
  }
}
```

**Key Features:**
- **Consistent Error Handling**: Standardized error messages and logging across all repositories
- **Input Validation**: TypeScript assertion functions for required parameters
- **Shared Prisma Instance**: All repositories use the same optimized Prisma client
- **Extensible Pattern**: Abstract base class allows for common functionality extension

## Performance Considerations

- Use dynamic imports for Apache ECharts to reduce bundle size
- Implement virtual scrolling for large datasets
- Cache AI responses appropriately
- Optimize images with Next.js Image component (data-ai) or similar patterns
- **Database**: Single Prisma Client instance prevents connection pool exhaustion
