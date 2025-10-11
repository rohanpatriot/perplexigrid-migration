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
- **Configuration**: Optimized Next.js config with performance and security enhancements ✅

## Database Setup

The database client is configured using Prisma ORM with global instance management:

```typescript
// lib/db.ts
import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const prisma = globalForPrisma.prisma ?? new PrismaClient();

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
```

**Features:**

- Global instance management prevents multiple connections during development
- Serverless-compatible for Next.js deployment
- Ready for Prisma Accelerate/Optimize extensions

## AI Response Validation

The AI integration includes comprehensive validation using Zod schemas:

```typescript
// lib/ai/validation.ts
import { AIResponseSchema, WidgetDataSchema } from "@/lib/ai/validation";

// Validate AI responses with type safety
const validatedResponse = AIResponseSchema.parse(aiResponse);
const validatedWidget = WidgetDataSchema.parse(widgetData);
```

**Supported Widget Types (22 total):**

- **Chart widgets (12)**: LineChart, BarChart, PieChart, AreaChart, PlotChart, Histogram, ScatterPlot, BoxPlot, HeatMap, WordCloud, BubbleChart, Treemap
- **Metric widgets (4)**: KPI, StatsCard, Progress, Gauge
- **Display widgets (6)**: Table, Text, SmallText, Image, Timeline, Map

**Type Safety:**

- Discriminated union ensures compile-time type checking
- Full TypeScript inference with `ValidatedAIResponse` and `ValidatedWidgetData`
- Extensible schema pattern for adding new widget types

## Theme System

The application includes a comprehensive theming system with dark/light mode support:

```tsx
// components/layout/theme-toggle.tsx
import { ThemeToggle } from "@/components/layout/theme-toggle";

// Usage in header or navigation
<ThemeToggle />;
```

**Features:**

- **CSS Variables**: Uses modern CSS variables for centralized theming
- **System Detection**: Automatically detects user's system preference
- **Manual Override**: Users can manually select light, dark, or system theme
- **Smooth Transitions**: Animated icon transitions between theme states
- **Accessibility**: Full keyboard navigation and screen reader support

**Theme Options:**

- **Light**: Clean, bright interface optimized for daylight use
- **Dark**: Reduced eye strain interface for low-light environments
- **System**: Automatically follows the user's operating system preference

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
│   ├── ai-elements/       # AI-specific components
│   ├── chat/              # Chat interface components ✅
│   │   ├── chat-panel.tsx # Main chat interface
│   │   └── chat-input.tsx # Message input component
│   └── layout/            # Layout components (header, theme toggle, etc.)
├── lib/
│   ├── db.ts             # Prisma client setup ✅
│   ├── ai/
│   │   └── validation.ts # AI response validation schemas ✅
│   └── repositories/     # Data access layer
│       └── base.ts       # Base repository class ✅
├── hooks/                  # Custom React hooks ✅
│   ├── use-messages.ts   # Chat message management hook
│   ├── use-data-source-dialogs.ts # Data source dialog state management
│   ├── use-data-sources.ts # Data source fetching and management
│   ├── use-projects.ts   # Project management operations
│   ├── use-auth.ts       # Authentication state management
│   └── ...              # Additional utility hooks
└── public/               # Static assets
```

## Chat Interface System

The application includes a comprehensive AI-powered chat interface for natural language dashboard creation:

```tsx
// components/chat/chat-panel.tsx
import { ChatPanel } from "@/components/chat/chat-panel";

// Usage in dashboard layout
<ChatPanel
  isOpen={isChatOpen}
  onClose={() => setIsChatOpen(false)}
  projectId={projectId}
  onDashboardLoading={setIsLoading}
/>;
```

**Features:**

- **Responsive Design**: Mobile sheet overlay and desktop side panel
- **AI Integration**: Direct integration with Perplexity Sonar API modes (f1, r1, r2, l1)
- **Real-time Messaging**: Live conversation with AI assistant using Vercel AI SDK
- **Widget Referencing**: Target specific widgets for focused modifications
- **Loading States**: Visual feedback during AI processing and dashboard generation
- **Message Persistence**: Automatic conversation history storage and retrieval

**Components:**

- **ChatPanel**: Main chat interface with responsive layouts
- **ChatInput**: Message input with keyboard shortcuts and widget referencing
- **useMessages**: Custom hook integrating Vercel AI SDK with project context

## Custom Hooks System

The application includes a comprehensive set of custom React hooks for state management and API integration:

```tsx
// Data source management with dialog states
import { useDataSourceDialogs } from "@/hooks/use-data-source-dialogs";

const {
  addDialog,
  deleteDialog,
  openAddDialog,
  handleAddDataSource,
  handleDeleteDataSource,
} = useDataSourceDialogs({ projectId, onSuccess: refreshData });
```

**Key Features:**

- **Type Safety**: Full TypeScript support with proper interfaces and error handling
- **Dialog Management**: Comprehensive state management for add, edit, and delete operations
- **API Integration**: RESTful API calls with loading states and error handling
- **Form State**: Automatic form validation and reset functionality
- **Toast Notifications**: User feedback through Sonner toast integration
- **Performance**: Optimized with useCallback and proper cleanup

**Available Hooks:**

- **useDataSourceDialogs**: Complete data source dialog state management
- **useDataSources**: Data source fetching and refresh operations
- **useMessages**: AI chat message management with Vercel AI SDK
- **useProjects**: Project CRUD operations and state management
- **useAuth**: Authentication state and user session management

See `docs/HOOKS_API.md` for detailed documentation and usage examples.

## Rate Limiting System

The application includes a comprehensive rate limiting system to prevent abuse and ensure fair usage:

```typescript
// lib/rate-limit.ts
import { rateLimit, RATE_LIMIT_CONFIGS } from "@/lib/rate-limit";

// Simple usage
const result = await rateLimit(`upload:${userId}`, 5, 60 * 1000);
if (!result.success) {
  return new Response(
    JSON.stringify({
      error: "Rate limit exceeded",
      retryAfter: result.retryAfter,
    }),
    { status: 429 }
  );
}
```

**Features:**

- **Per-User Limits**: Rate limits applied per authenticated user
- **Endpoint-Specific**: Different limits for different operation types
- **Standard Headers**: HTTP rate limit headers (X-RateLimit-\*)
- **Graceful Fallback**: Continues operation if rate limiting fails
- **In-Memory Storage**: Fast O(1) operations with automatic cleanup

**Rate Limit Configuration:**

- **AI Endpoints**: 10 requests/minute (general AI operations)
- **Heavy AI Operations**: 5 requests/minute (f1 mode with web search)
- **Light AI Operations**: 20 requests/minute (l1 mode)
- **File Uploads**: 5 requests/minute (storage and processing intensive)
- **General API**: 100 requests/minute (standard CRUD operations)

## Next.js Configuration

The application includes a comprehensive Next.js configuration optimized for production deployment:

```typescript
// next.config.ts
const nextConfig: NextConfig = {
  output: "standalone", // Docker deployment support
  images: {
    domains: ["lh3.googleusercontent.com", "storage.googleapis.com"],
    formats: ["image/webp", "image/avif"],
    minimumCacheTTL: 2678400, // 31 days cache
  },
  experimental: {
    serverActions: { allowedOrigins: ["localhost:3000"] },
    cacheComponents: true,
    optimizePackageImports: ["@/components/ui", "lucide-react", "recharts"],
  },
};
```

**Key Features:**

- **Standalone Output**: Optimized for Docker and serverless deployment
- **Image Optimization**: WebP/AVIF formats with extended caching (31 days)
- **Security Headers**: X-Frame-Options, X-Content-Type-Options, Referrer-Policy
- **Bundle Optimization**: Tree shaking, code splitting, and vendor chunking
- **Caching Strategy**: Differentiated cache TTL for static assets (1 year) and API responses (5 minutes)
- **Performance**: SWC minification, compression, and optimized package imports

## Implementation Status

- [x] **Database Client**: Prisma client with global instance management
- [x] **Repository Layer**: BaseRepository abstract class with error handling and validation utilities
- [x] **AI Validation**: Comprehensive Zod schemas for all 22 widget types with type-safe AI response validation
- [x] **Theme System**: Dark/light mode toggle with next-themes integration
- [x] **Chat Interface**: AI-powered conversation system with responsive design
- [x] **Custom Hooks**: Comprehensive hook system for state management and API integration
- [x] **Rate Limiting**: Comprehensive rate limiting system with configurable limits per endpoint type
- [x] **Next.js Configuration**: Production-optimized configuration with performance and security enhancements
- [ ] **Authentication**: NextAuth.js with Google OAuth
- [ ] **AI Integration**: Perplexity Sonar API integration
- [ ] **Widget System**: 21+ widget types with Apache ECharts
- [ ] **Dashboard Grid**: Drag-and-drop layout with React Grid Layout
- [ ] **File Upload**: Google Cloud Storage integration

## Documentation

- **API Documentation**: See `docs/` directory for detailed API references
  - `docs/HOOKS_API.md` - Custom React hooks documentation
  - `docs/API_ROUTES.md` - REST API endpoints (includes rate limiting details)
  - `docs/WIDGET_API.md` - Widget system documentation
  - `docs/DEPLOYMENT.md` - Deployment guide with configuration details
  - Rate limiting implementation details in `lib/rate-limit.ts`
  - Next.js configuration details in `next.config.ts`
- **Specifications**: See `.kiro/specs/perplexigrid-migration/`
- **Architecture**: See `.kiro/steering/` for implementation guidance
- **Original Codebase**: Reference `perplexigrid/` for feature parity

## Related Resources

- [Next.js Documentation](https://nextjs.org/docs)
- [shadcn/ui Components](https://ui.shadcn.com)
- [Prisma Documentation](https://prisma.io/docs)
- [Perplexity API](https://docs.perplexity.ai)
