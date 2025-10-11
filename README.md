# PerplexiGrid Migration Project

This repository contains the migration of PerplexiGrid from React + Vite + Material-UI to Next.js 15 + shadcn/ui, while preserving all functionality and improving performance.

## Repository Structure

```
/
├── data-ai/           # Next.js 15 modern implementation (target)
├── perplexigrid/      # Original React + Vite implementation (reference)
├── .codex/           # Code reviews and documentation
└── .kiro/            # Kiro IDE configuration and specs
```

## Projects

### Data-AI (Next.js 15 - Target Implementation)

Modern reimplementation of PerplexiGrid using:

- **Next.js 15** with App Router and Turbopack
- **React 19** with modern hooks
- **shadcn/ui** components built on Radix UI
- **Tailwind CSS 4** for styling
- **Apache ECharts** for data visualization
- **Google Cloud** services (SQL, Storage, Functions)
- **Prisma ORM** for database management

### PerplexiGrid (Original - Reference Implementation)

Original implementation using:

- **React 19** with Vite 6
- **Material-UI 7** for components
- **Apache ECharts 5.6** for visualization
- **Supabase** for backend services
- **PostgreSQL** with Row Level Security

## Key Features

- 🤖 **AI-Powered Dashboard Generation** using Perplexity Sonar API
- 📊 **25+ Widget Types** including charts, KPIs, tables, maps, and media
- 🎯 **Natural Language Interface** for dashboard creation
- 🔄 **Live Data Integration** with web search capabilities
- 🎨 **Drag-and-Drop Grid Layout** with automatic saving
- 📤 **Export Capabilities** (PDF, PNG, shareable links)
- 🌙 **Theme Support** with dark/light modes
- 🔐 **Authentication** and project management

## Getting Started

### Data-AI (Next.js)

```bash
cd data-ai
npm install
npm run dev
```

### PerplexiGrid (Original)

```bash
cd perplexigrid/client
npm install
npm run dev
```

## Development Guidelines

This project follows strict implementation guidelines to ensure feature parity:

1. **Reference Implementation**: Always study the original PerplexiGrid code before implementing features
2. **Component Translation**: Map Material-UI components to shadcn/ui equivalents
3. **Data Structure Preservation**: Maintain identical TypeScript interfaces and API contracts
4. **User Experience Consistency**: Preserve all workflows and interaction patterns

## Documentation

Comprehensive documentation is available in the `.kiro/steering/` directory:

- Architecture overview and design principles
- Widget system documentation (21+ widget types)
- AI integration patterns and Perplexity Sonar API usage
- Chat interface implementation and AI conversation system
- Database schema and API documentation
- Frontend and backend architecture guides

## Migration Status

This is an active migration project. The original PerplexiGrid implementation serves as the reference for all features being migrated to the modern Next.js stack.

## Technology Stack Comparison

| Feature    | Original (PerplexiGrid) | Target (Data-AI) |
| ---------- | ----------------------- | ---------------- |
| Framework  | React + Vite            | Next.js 15       |
| UI Library | Material-UI 7           | shadcn/ui        |
| Styling    | Emotion + Tailwind      | Tailwind CSS 4   |
| Backend    | Supabase                | Google Cloud     |
| Database   | PostgreSQL (Supabase)   | Google Cloud SQL |
| ORM        | Supabase Client         | Prisma           |
| Auth       | Supabase Auth           | Google OAuth     |
| Charts     | Apache ECharts          | Apache ECharts   |

## Contributing

1. Study the original implementation in `perplexigrid/`
2. Follow the architectural guidelines in `.kiro/steering/`
3. Maintain feature parity and user experience consistency
4. Use shadcn/ui components and Next.js 15 patterns
5. Preserve all TypeScript interfaces and API contracts

## License

[Add your license here]
