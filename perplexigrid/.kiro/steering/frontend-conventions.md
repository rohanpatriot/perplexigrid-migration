---
inclusion: fileMatch
fileMatchPattern: "client/**/*"
---

# Frontend Development Conventions

## Component Structure
- Use functional components with hooks
- Follow the container/presentational pattern
- One component per file with clear naming
- Export components as default exports

## File Organization
```
src/
├── app/                    # Feature modules
│   ├── auth/              # Authentication features
│   ├── dashboard/         # Dashboard functionality
│   └── projects/          # Project management
├── shared/                # Shared utilities
│   ├── components/        # Reusable UI components
│   ├── hooks/            # Custom React hooks
│   └── utils/            # Helper functions
├── theme/                # Material-UI theming
└── types/                # TypeScript definitions
```

## Naming Conventions
- **Components**: PascalCase (e.g., `DashboardGrid.tsx`)
- **Hooks**: camelCase with `use` prefix (e.g., `useWidgets.ts`)
- **Utilities**: camelCase (e.g., `apiClient.ts`)
- **Types**: PascalCase interfaces (e.g., `Widget`, `Project`)

## Material-UI Guidelines
- Use the theme system for consistent styling
- Leverage breakpoints for responsive design
- Prefer `sx` prop over custom CSS
- Use Material-UI components over custom implementations

## State Management
- Use React Context for global state (theme, user)
- Custom hooks for data fetching and business logic
- Local state with `useState` for component-specific data
- Real-time updates via Supabase subscriptions

## Widget System
- All widgets extend from `WidgetBase` component
- Use `WidgetFactory` for dynamic widget rendering
- Follow widget type definitions in `WidgetUtil.ts`
- Implement proper error boundaries for widget failures

## Performance Best Practices
- Use `React.memo` for expensive components
- Implement proper dependency arrays in hooks
- Lazy load routes and heavy components
- Optimize bundle size with dynamic imports

## Reference Files
- Widget Types: #[[file:client/src/app/dashboard/components/widgets/util/WidgetUtil.ts]]
- Theme Configuration: #[[file:client/src/theme/theme.ts]]
- API Client: #[[file:client/src/app/api/api.ts]]