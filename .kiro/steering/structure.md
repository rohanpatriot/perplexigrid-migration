# Project Structure

## Repository Organization

This is a monorepo containing two main projects:

```
/
├── data-ai/           # Next.js 15 modern implementation
├── perplexigrid/      # Original React + Vite implementation
└── .kiro/            # Kiro IDE configuration and specs
```

## Data-AI Project Structure (Next.js 15)

```
data-ai/
├── app/                    # Next.js App Router
│   ├── globals.css        # Global styles
│   ├── layout.tsx         # Root layout component
│   └── page.tsx           # Home page
├── components/
│   ├── ai-elements/       # AI-specific UI components
│   │   ├── artifact.tsx   # AI artifact display
│   │   ├── canvas.tsx     # Interactive canvas
│   │   ├── conversation.tsx # Chat interface
│   │   ├── message.tsx    # Chat messages
│   │   ├── prompt-input.tsx # AI prompt input
│   │   └── ...           # Other AI components
│   └── ui/               # shadcn/ui components
│       ├── button.tsx    # Base button component
│       ├── card.tsx      # Card layouts
│       ├── dialog.tsx    # Modal dialogs
│       └── ...          # Other UI primitives
├── hooks/                # Custom React hooks
├── lib/                  # Utility functions
│   └── utils.ts         # Common utilities
├── public/              # Static assets
├── components.json      # shadcn/ui configuration
├── next.config.ts       # Next.js configuration
├── package.json         # Dependencies and scripts
├── tailwind.config.js   # Tailwind CSS configuration
└── tsconfig.json        # TypeScript configuration
```

## PerplexiGrid Project Structure (Original)

```
perplexigrid/
├── client/                    # React frontend
│   ├── src/
│   │   ├── app/              # Feature modules
│   │   │   ├── auth/         # Authentication
│   │   │   │   ├── components/
│   │   │   │   ├── hooks/
│   │   │   │   └── pages/
│   │   │   ├── dashboard/    # Main dashboard feature
│   │   │   │   ├── components/
│   │   │   │   │   ├── chat/        # Chat interface
│   │   │   │   │   ├── dataSources/ # Data source management
│   │   │   │   │   ├── export/      # Export functionality
│   │   │   │   │   ├── share/       # Sharing features
│   │   │   │   │   └── widgets/     # Widget system
│   │   │   │   │       ├── basic/   # Basic chart widgets
│   │   │   │   │       ├── charts/  # Advanced charts
│   │   │   │   │       ├── media/   # Media widgets
│   │   │   │   │       └── metrics/ # KPI widgets
│   │   │   │   ├── hooks/
│   │   │   │   ├── pages/
│   │   │   │   └── store/
│   │   │   └── projects/     # Project management
│   │   ├── shared/           # Shared components
│   │   ├── theme/            # Theme configuration
│   │   └── types/            # TypeScript definitions
│   └── package.json
└── server/                   # Supabase backend
    └── supabase/
        ├── functions/        # Edge functions
        └── config.toml       # Supabase configuration
```

## Architectural Patterns

### Feature-Based Organization
- Group related components, hooks, and pages by feature
- Each feature module is self-contained with its own types and utilities
- Shared components live in dedicated shared directories

### Component Hierarchy
```
Page Components (routes)
├── Layout Components (structure)
├── Feature Components (business logic)
├── UI Components (reusable primitives)
└── Base Components (shadcn/ui or MUI)
```

### Data Flow Patterns
- **Props down, events up**: Standard React data flow
- **Custom hooks**: Encapsulate business logic and API calls
- **Context providers**: Share state across component trees
- **Server components**: Leverage Next.js server-side rendering (data-ai)

## File Naming Conventions

### Components
- **PascalCase** for component files: `DashboardPage.tsx`
- **camelCase** for utility files: `chartThemeUtil.ts`
- **kebab-case** for asset files: `logo-icon.svg`

### Directories
- **camelCase** for feature directories: `dataSources/`
- **kebab-case** for asset directories: `public/icons/`

### API Routes (Next.js)
- **kebab-case** for route segments: `api/data-sources/`
- **[brackets]** for dynamic routes: `api/projects/[id]/`

## Import Patterns

### Absolute Imports
```typescript
// data-ai (Next.js)
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

// perplexigrid
import { WidgetFactory } from '@/app/dashboard/components/widgets/WidgetFactory'
```

### Barrel Exports
```typescript
// components/ui/index.ts
export { Button } from './button'
export { Card } from './card'
export { Dialog } from './dialog'
```

## Configuration Files

### Essential Config Files
- `package.json`: Dependencies and scripts
- `tsconfig.json`: TypeScript configuration
- `tailwind.config.js`: Styling configuration
- `next.config.ts` (data-ai) or `vite.config.ts` (perplexigrid): Build configuration
- `components.json` (data-ai): shadcn/ui configuration

### Environment Variables
- Store sensitive data in `.env.local` (Next.js) or `.env` (Vite)
- Use `NEXT_PUBLIC_` prefix for client-side variables (Next.js)
- Document required environment variables in README

## Widget System Architecture

### Widget Types Organization
```
widgets/
├── basic/          # Line, Bar, Pie, Area, Table
├── charts/         # Scatter, Histogram, BoxPlot
│   └── advanced/   # Bubble, HeatMap, TreeMap, WordCloud
├── media/          # Image, Map, Text, Timeline
├── metrics/        # KPI, Stats, Gauge, Progress
├── dialogs/        # Edit, Delete modals
└── util/           # Shared utilities
```

### Widget Implementation Pattern
1. **Base Widget**: Common functionality and layout
2. **Specific Widget**: Chart-specific logic and rendering
3. **Widget Factory**: Dynamic widget creation and type mapping
4. **Widget Dialogs**: Edit and configuration interfaces