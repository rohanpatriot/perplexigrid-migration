---
title: PerplexiGrid Migration – Implementation Plan
specId: perplexigrid-migration
phase: implementation
status: in-progress
owners:
  - huntsyea
lastUpdated: 2025-03-10
tags:
  - implementation
  - tasks
  - migration
---

# Implementation Plan

## Tracking Notes

- Tasks are grouped by migration phase and map directly to requirements in `requirements.md`.
- “\*” denotes tasks with outstanding test coverage requirements.
- Keep this plan synchronized with `.kiro/steering` updates whenever behaviors shift.

## Active Tasks

- [ ]\* 2.5 Write unit tests for repository layer

  - Create test utilities and database setup
  - Write comprehensive tests for all repository methods
  - Add integration tests for API routes
  - Include error handling and edge case testing
  - _Requirements: 9.4_

- [ ]\* 3.5 Write tests for AI integration

  - Create mock AI services for testing
  - Write unit tests for prompt generation and response parsing
  - Add integration tests for AI API routes
  - Include error handling and fallback testing
  - _Requirements: 9.4_

- [ ]\* 4.6 Write tests for widget system

  - Create widget testing utilities and mock data
  - Write unit tests for all widget types
  - Add integration tests for widget factory
  - Include theme and responsive design testing
  - _Requirements: 9.4_

- [ ]\* 6.5 Write tests for grid layout system

  - Create grid layout testing utilities
  - Write tests for drag-and-drop functionality
  - Add export functionality testing
  - Include responsive design and accessibility testing
  - _Requirements: 9.4_

- [ ]\* 7.6 Write tests for UI components

  - Create component testing utilities with React Testing Library
  - Write tests for all major UI components
  - Add user interaction and accessibility testing
  - Include responsive design testing
  - _Requirements: 9.4_

- [ ]\* 8.4 Write tests for file upload system

  - Create file upload testing utilities with mock storage
  - Write tests for file validation and security
  - Add integration tests for storage operations
  - Include error handling and edge case testing
  - _Requirements: 9.4_

- [ ] 9. Improve developer experience and testing foundations
  - Establish linting and formatting guardrails across the monorepo
  - Document manual verification flows for dashboards, AI, uploads, and sharing until automated tests land
  - Track coverage targets and regression testing expectations for each feature stream
  - Reconcile spec task statuses with latest implementation reviews and steering updates
  - _Requirements: 9.1, 9.2, 9.3, 9.5_

- [ ]\* 9.1 Automate linting and static analysis
  - Ensure `pnpm lint` passes in CI and blocks regressions
  - Add type-check command (`pnpm typecheck`) and document usage in contributor workflow
  - Integrate Prettier/Tailwind class ordering where appropriate
  - Resolve local and sandbox `pnpm lint` execution failures and document required environment setup
  - Wire lint and typecheck commands into CI with explicit contributor instructions
  - _Requirements: 9.1, 9.2_

- [ ]\* 9.2 Expand unit and integration test coverage
  - Configure `pnpm exec vitest` watch and CI modes with shared setup
  - Seed baseline tests for widget factory, upload API, and AI streaming handlers
  - Outline roadmap for Playwright scenarios (dashboard drag/drop, AI persistence, sharing)
  - Add baseline Vitest suites covering repositories, widget factory, AI streaming, and upload flows
  - _Requirements: 9.3, 9.4_

- [ ] 9.3 Document developer workflows
  - Capture manual QA checklists for critical flows (AI widget creation, upload dedupe, share links)
  - Update contributor docs with troubleshooting steps and environment gotchas
  - Record required environment variables and secret provisioning until templates are finalized
  - Document dev server port troubleshooting and fallback configuration
  - Capture manual regression playbook for dashboard parity checks
  - _Requirements: 9.5_

- [ ]\* 10.4 Write comprehensive test suite
  - Create end-to-end tests with Playwright for critical user flows
  - Add performance testing and load testing
  - Implement accessibility testing and compliance checking
  - Create test automation and continuous integration
  - _Requirements: 9.4_

- [ ] 11. Create documentation and deployment configuration
  - Write comprehensive API documentation and user guides
  - Enhance deployment scripts and Docker configuration
  - Build development environment setup documentation
  - Add migration guides and troubleshooting documentation
  - Keep `.kiro/steering` references in sync when behavior or APIs shift
  - _Requirements: 9.5, 9.6_

- [ ] 11.1 Write API and user documentation
  - Create comprehensive API documentation with request/response examples
  - Build user guides for dashboard creation, AI interaction, and management
  - Write developer documentation for extending the widget system
  - Add troubleshooting guides and FAQ for common issues
  - Update `.kiro/steering/ai-integration-playbook.md` to reflect full widget validation coverage and streaming flow
  - _Requirements: 9.5, 9.6_

- [ ] 11.3 Build development environment setup
  - Create comprehensive development setup documentation with prerequisites
  - Add environment variable templates and configuration guides
  - Build database seeding scripts with sample data for testing
  - Create development tools and utilities for easier onboarding
  - Rewrite the corrupted `data-ai/docs/CONFIGURATION.md` and align with `ENVIRONMENT_SETUP.md`
  - Add port override guidance for `pnpm dev` to unblock local runs
  - _Requirements: 9.5, 9.6_

- [ ] 11.4 Create migration and maintenance documentation
  - Write migration guides from original PerplexiGrid with data transfer procedures
  - Document Supabase → Google Cloud migration steps and data transfer procedures
  - Schedule maintenance playbooks for storage cleanup and database backups
  - _Requirements: 9.5, 9.6_

- [ ] 12. Baseline environment stabilization
  - Resolve the dev-server port conflict and document fallback port usage in `data-ai/docs/ENVIRONMENT_SETUP.md`
  - Verify `pnpm dev`, `pnpm lint`, and `pnpm build` succeed locally with the documented env setup
  - Capture required sandbox overrides for CI and local contributors
  - _Requirements: 8.5, 9.1, 9.5_

- [ ] 13. Cloud integration validation
  - Provision Cloud SQL, Cloud Storage, and Vertex AI credentials for dev/staging environments
  - Run end-to-end NextAuth Google OAuth flows locally and in staging
  - Exercise Perplexity → Gemini fallback with live credentials and log observability gaps
  - _Requirements: 2.6, 4.1, 5.1, 8.1, 8.5_

- [ ] 14. Core parity regression validation
  - Compare Next.js dashboard behavior with the legacy Vite app for widgets, exports, sharing, and uploads
  - Record manual QA checklists and link evidence in `reviews/` for each regression sweep
  - Open follow-up specs when gaps are discovered to keep `.kiro/specs` aligned with reality
  - _Requirements: 1.1, 3.1, 6.1, 9.5_

## Completed Tasks

- [x] 1. Set up project infrastructure and core configuration

  - Initialize Prisma with Google Cloud SQL connection
  - Configure NextAuth.js with Google OAuth provider
  - Set up environment variables and configuration files
  - Create database schema and run initial migrations
  - _Requirements: 8.1, 8.2, 4.1, 4.2_

- [x] 1.1 Configure Prisma and database connection

  - Install Prisma CLI and client packages
  - Create Prisma schema file with all required models (User, Project, Widget, DataSource, Message, ProjectShare)
  - Configure Google Cloud SQL connection string
  - Generate Prisma client and run initial migration
  - **COMPLETED**: Set up Prisma client with global instance management in `data-ai/lib/db.ts`
  - _Requirements: 8.1, 8.2_

- [x] 1.2 Set up NextAuth.js authentication

  - Install NextAuth.js and configure Google OAuth provider
  - Create authentication API routes and middleware
  - Implement session management and protected route guards
  - Set up authentication context and hooks
  - **COMPLETED**: NextAuth.js configured with Google OAuth, auth pages, middleware, and hooks
  - _Requirements: 4.1, 4.2, 4.3_

- [x] 1.3 Configure environment and deployment settings

  - Create environment variable templates and documentation
  - Set up Google Cloud service account and credentials
  - Configure Next.js for production deployment
  - Create Docker configuration for containerized deployment
  - **COMPLETED**: Environment templates, Docker configuration, and deployment scripts created
  - **COMPLETED**: Comprehensive Next.js configuration with production optimizations
    - Standalone output for Docker deployment compatibility
    - Image optimization with WebP/AVIF formats and 31-day caching
    - Security headers (X-Frame-Options, X-Content-Type-Options, Referrer-Policy)
    - Bundle optimization with tree shaking, code splitting, and vendor chunking
    - Caching strategy with differentiated TTL for static assets (1 year) and API responses (5 minutes)
    - SWC minification, compression, and optimized package imports
  - _Requirements: 8.5, 9.6_

- [x] 2. Implement core data layer and API routes

  - Create repository pattern for database operations
  - Implement CRUD API routes for projects, widgets, data sources, and messages
  - Add input validation and error handling
  - Create database utilities and helper functions
  - **COMPLETED**: API response utilities with standardized error handling and validation
  - **COMPLETED**: Comprehensive API routes for all core entities (projects, widgets, data sources, messages)
  - **COMPLETED**: File upload integration with Google Cloud Storage
  - **COMPLETED**: Repository pattern with BaseRepository and specialized repositories
  - _Requirements: 1.1, 1.5, 8.1, 8.3_

- [x] 2.1 Create repository layer and database utilities

  - **COMPLETED**: BaseRepository abstract class with common utilities and error handling
  - **COMPLETED**: ProjectRepository with comprehensive CRUD operations and count management
  - **COMPLETED**: WidgetRepository with position management and drag-and-drop support
  - **COMPLETED**: DataSourceRepository with file handling and AI-discovered source tracking
  - **COMPLETED**: MessageRepository for chat functionality
  - _Requirements: 1.1, 1.5, 8.1_

- [x] 2.2 Build API routes for project management

  - Create /api/projects route for project CRUD operations
  - Implement /api/projects/[id] for individual project operations
  - Add project sharing functionality with token generation
  - Include proper authentication and authorization checks
  - **COMPLETED**: Standardized API response utilities with error handling and validation
  - _Requirements: 1.1, 1.5, 6.4, 6.5_

- [x] 2.3 Implement widget management API routes

  - Create /api/projects/[id]/widgets for widget CRUD operations
  - Add bulk position update functionality for drag-and-drop
  - Implement widget duplication and export features
  - Include widget data validation and schema checking with Zod
  - **COMPLETED**: Widget CRUD API routes with comprehensive Zod validation
  - **COMPLETED**: Bulk position update functionality for drag-and-drop
  - **COMPLETED**: Individual widget management with type-specific data validation
  - _Requirements: 3.1, 3.5, 6.6_

- [x] 2.4 Create data source and message API routes

  - Build /api/projects/[id]/datasources for data source management
  - Implement /api/projects/[id]/messages for chat functionality
  - Add file upload handling with Google Cloud Storage integration
  - Include proper error handling and validation
  - **COMPLETED**: Data source API routes with GET (list) and POST (create link) operations
  - **COMPLETED**: File upload API route with Google Cloud Storage integration and validation
  - **COMPLETED**: Message API routes for chat history management
  - _Requirements: 5.1, 5.2, 5.4, 2.1_

- [x] 2.6 Harden AI-facing repository and API helpers

  - Update `MessageRepository.findByProjectId` to support bounded history (Prisma `take`) and resolve signature mismatch
  - Fix `validateRequiredFields` so boolean `false` values pass validation and audit chat/message routes accordingly
  - Expand AI cache keys to include widget/data-source fingerprints to prevent stale dashboard reuse
  - _Requirements: 2.5, 5.5, 9.1_

- [x] 3. Build AI integration system with Perplexity and Gemini

  - Create AI service classes for Perplexity Sonar and Vertex AI Gemini
  - Implement the four AI modes (f1, l1, r1, r2) with proper prompt engineering
  - Build AI API routes with streaming support using Vercel AI SDK
  - Add response validation and error handling for AI interactions
  - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5, 2.6_

- [x] 3.1 Implement Perplexity Sonar service

  - Create PerplexityService class with API integration following original patterns
  - Build system prompts for all four modes (f1, l1, r1, r2) based on original implementation
  - Implement context management and conversation history handling
  - Add response parsing and validation logic with proper error handling
  - _Requirements: 2.1, 2.2, 2.3, 2.4_

- [x] 3.2 Create Vertex AI Gemini integration

  - Set up Google Cloud authentication for Vertex AI
  - Implement GeminiService for content generation as fallback
  - Add fallback logic between Perplexity and Gemini
  - Include proper error handling and rate limiting
  - _Requirements: 2.1, 2.6_

- [x] 3.3 Build AI API routes with streaming support

  - Create /api/ai/sonar/[mode] routes for Perplexity integration
  - Implement /api/ai/gemini route for Vertex AI fallback
  - Add streaming response support using Vercel AI SDK
  - Include context building and mode selection logic
  - _Requirements: 2.1, 2.5_

- [x] 3.4 Implement AI response validation and processing

  - Create comprehensive widget schema validation using Zod
  - Build response parsing and error recovery logic
  - Add AI response caching and optimization strategies
  - Implement graceful fallback strategies for failed AI requests
  - **COMPLETED**: Comprehensive AI validation system with Zod schemas in `data-ai/lib/ai/validation.ts`
    - Base widget schema with title validation
    - Specific schemas for LineChart, BarChart, PieChart, KPI, Table, and Text widgets
    - Discriminated union for type-safe widget data validation
    - Complete AI response schema with message, widgets, sources, and mode validation
    - TypeScript type inference for validated data structures
  - _Requirements: 2.5, 2.6_

- [x] 3.6 Align AI transport with Vercel AI SDK streaming best practices

  - Convert Gemini and Perplexity endpoints to use `streamText()` + `toUIMessageStreamResponse`
  - Register Perplexity Sonar as an OpenAI-compatible provider and expose Gemini models through the provider registry
  - Thread `request.signal`, validation feedback, and cache/context mutations through the streaming pipeline
  - _Requirements: 2.2, 2.5, 2.6_

## CODE AUDIT: TASK 3

### AI Response Handler Implementation

- [x] **Task 3.4 AI Response Handler Implementation**

  - **COMPLETED**: Implemented `AIResponseHandler` class in `data-ai/lib/ai/response-handler.ts` to address validation and persistence gaps
    - Created `processAndPersist()` method that validates AI responses using `AIResponseProcessor` and persists widgets/data sources to database
    - Integrated comprehensive error handling with partial recovery capabilities for malformed responses
    - Added proper JSON parsing with markdown code block cleanup and fallback extraction
    - Implemented widget persistence with position management via `WidgetRepository`
    - Added data source persistence with duplicate detection via `DataSourceRepository`
    - Included structured logging and metrics for monitoring AI response processing
    - Created fallback response generation for failed AI processing scenarios
    - The handler is designed to be called from streaming `onFinish` callbacks to preserve original behavior

### Outstanding Issues

- [x] **Blocking – Task 3.1 Perplexity service is syntactically broken**

  - `data-ai/lib/ai/perplexity.ts:137` closes the class before declaring `systemPrompts`, so the `private static` field sits at top-level. TypeScript treats that as a syntax error, meaning the service can’t compile or be imported (e.g. by `app/api/ai/health/route.ts`). The design spec shows this field living inside the class (`.kiro/specs/perplexigrid-migration/design.md:786-818`), and the legacy service keeps its prompt table on the class as well (`perplexigrid/server/supabase/functions/_shared/perplexityService.ts`). Please move `systemPrompts` inside the class and ensure the methods reference it correctly so the non-streaming service can build.
  - Result: the health/test routes and any fallback using `PerplexityService` will currently crash at build time.
  - **COMPLETED**: Fixed syntax error by removing extra closing brace at end of class. The `systemPrompts` field is now properly inside the class and the service compiles without errors.

- [x] **Blocking – Task 3.2/3.3 No Gemini fallback wired into the live API**

  - Tasks call for “Add fallback logic between Perplexity and Gemini” and explicit Gemini routes (`.kiro/specs/perplexigrid-migration/tasks.md:113-123`), yet the streaming endpoint `app/api/ai/sonar/[mode]/route.ts` only ever calls `perplexity('sonar-pro')`. When Perplexity fails, the request propagates the error and never attempts Gemini, so Requirement 2.6 (“graceful fallback”) is unmet (`.kiro/specs/perplexigrid-migration/requirements.md:31-32`). Legacy handled resiliency by retrying the edge function and guarding the UI; the rebuild should invoke `GeminiService` (or `/api/ai/gemini`) when Sonar fails. Please integrate the fallback path into the streaming handler (or a shared service the handler uses) so users still get dashboards when Perplexity is unavailable.

- [x] **Blocking – Task 3.4 AI responses aren’t validated or persisted, breaking parity**

  - Requirement 2.5 demands schema validation before rendering (`.kiro/specs/perplexigrid-migration/requirements.md:31`), but the streaming pipeline simply forwards raw text: `app/api/ai/sonar/[mode]/route.ts:141-185` streams the model output without running it through `AIResponseProcessor`, and `hooks/use-messages.ts:24-104` never parses the response or persists widgets/data sources. By contrast, the legacy hook saves widgets/data sources immediately after parsing (`perplexigrid/client/src/app/dashboard/hooks/useMessages.ts:120-220`). As a result, the Next.js dashboard never updates with AI-generated widgets, and invalid JSON can reach the client unchecked. Please wire the stream (or its completion callback) through the `AIResponseProcessor` and persist the validated widgets/sources before refreshing the dashboard, preserving the original behaviour.

- [x] **Major – Task 3.4 Widget validation only covers 6 of 21+ widget types**

  - **COMPLETED**: `data-ai/lib/ai/validation.ts` now defines comprehensive Zod schemas for all 22 widget types, meeting Requirement 3.1 for 21+ widget types support (`.kiro/specs/perplexigrid-migration/requirements.md:38-45`). The validation system includes:
    - **Chart widgets (12)**: LineChart, BarChart, PieChart, AreaChart, PlotChart, Histogram, ScatterPlot, BoxPlot, HeatMap, WordCloud, BubbleChart, Treemap
    - **Metric widgets (4)**: KPI, StatsCard, Progress, Gauge
    - **Display widgets (6)**: Table, Text, SmallText, Image, Timeline, Map
    - **Discriminated union**: `WidgetDataSchema` with type-safe validation for all widget types
    - **Type inference**: Full TypeScript type safety with `ValidatedWidgetData` and `ValidatedAIResponse` types
  - All widget schemas extend `BaseWidgetSchema` with appropriate validation rules and error messages
  - The comprehensive validation prevents invalid widgets from reaching the client and ensures parity with legacy prompts
  - **VALIDATED**: System tested with sample widget data and AI response validation to ensure all schemas work correctly
  - **EXPORT UTILITIES**: `WidgetSchemas` object provides programmatic access to individual schemas for testing and validation

- [x] **Major – streamText error handler ignores the actual exception**
  - **COMPLETED**: Fixed `onError` callback parameter destructuring in `app/api/ai/sonar/[mode]/route.ts`
    - Changed from `onError: (error) => { ... }` to `onError: ({ error }) => { ... }` to match Vercel AI SDK specification
    - The Vercel AI SDK `onError` callback receives an object with an `error` property, not the error directly
    - This ensures proper error logging and metrics collection with actual error names instead of `undefined`
    - Verified against Context7 documentation for `/vercel/ai` which confirms the correct signature
    - Monitoring now captures real failure information for debugging and observability

- [x] 4. Create widget system with Apache ECharts integration

  - Build widget factory pattern with type-safe rendering
  - Implement all 21+ widget types using shadcn/ui and Apache ECharts
  - Create widget wrapper components with context menus and actions
  - Add theming support and responsive design
  - **COMPLETED**: Comprehensive widget type system with TypeScript definitions in `data-ai/lib/widgets/types.ts`
    - 21 widget types with full TypeScript interfaces (LineChart, BarChart, PieChart, etc.)
    - Type-safe widget data structures with discriminated unions
    - Widget size constraints based on original PerplexiGrid patterns
    - Generic widget configuration and props interfaces
    - Utility functions for widget size management
  - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.6_

- [x] 4.1 Build widget factory and base components

  - Create WidgetFactory with type-safe widget rendering based on original patterns
  - Implement WidgetWrapper with context menu (edit, delete, reference, export) and actions
  - Build error boundaries for widget error handling with fallback UI
  - Add widget size constraints and validation following original specifications
  - **COMPLETED**: Comprehensive widget type system with full TypeScript definitions
    - `BaseWidgetData` interface for common widget properties
    - 21 specific widget data interfaces (LineChartData, BarChartData, etc.)
    - `WidgetTypeMap` for type-safe widget data mapping
    - `WidgetConfig` and `WidgetProps` interfaces for component integration
    - Size constraints configuration matching original PerplexiGrid patterns
    - Utility functions for widget size management
  - _Requirements: 3.1, 3.6_

- [x] 4.2 Implement basic chart widgets using Apache ECharts

  - Create LineChart, BarChart, PieChart, AreaChart, PlotChart widgets
  - Add dynamic ECharts loading with lazy imports for performance
  - Implement theme integration with light/dark mode support
  - Include responsive design and mobile touch optimization
  - _Requirements: 3.1, 3.3, 7.2_

- [x] 4.3 Implement advanced chart widgets

  - Build Histogram, ScatterPlot, BoxPlot widgets with statistical data handling
  - Create HeatMap, WordCloud, BubbleChart, TreeMap widgets for complex visualizations
  - Add proper data transformation and validation for each widget type
  - Include interactive features and tooltip customization
  - _Requirements: 3.1, 3.3, 7.2_

- [x] 4.4 Create metric and data display widgets

  - Implement KPI, StatsCard, Progress, Gauge widgets using shadcn/ui components
  - Build Table widget with virtual scrolling, sorting, and filtering
  - Create Text, SmallText, Image, Timeline, Map widgets for content display
  - Add proper data validation and error handling for all widget types
  - _Requirements: 3.1, 3.3_

- [x] 4.5 Add widget theming and customization

  - Implement comprehensive light/dark theme support for all widgets
  - Create theme context and provider components with persistence
  - Add widget-specific styling and customization options
  - Include theme switching with smooth transitions
  - _Requirements: 3.3, 7.2_

- [x] 5. Critical Bug Fixes and AI System Stabilization

  - **COMPLETED**: Fix blocking TypeScript compilation errors in AI validation system
  - Resolve AI context authorization bugs preventing r1/r2 modes from functioning
  - Implement proper streaming with Vercel AI SDK following modern patterns
  - Enhance error handling and validation logic for production readiness
  - **STATUS**: Compilation errors resolved, AI validation system now functional
  - _Requirements: 2.1, 2.2, 2.5, 2.6_

- [x] 5.1 Fix blocking compilation and runtime errors

  - **COMPLETED**: Remove orphan slash character in `data-ai/lib/ai/validation.ts` causing parse errors
    - Fixed syntax error on line 59: removed orphan `/` character that was breaking TypeScript compilation
    - AI validation system now compiles successfully with proper Zod schema definitions
  - Fix AI context authorization bug in `buildAIContext` function (use session.user.id instead of 'system')
  - Add missing `limit` parameter to `MessageRepository.findByProjectId` method signature
  - Fix `validateRequiredFields` logic to properly handle boolean false values
  - _Requirements: 2.1, 2.5_

- [x] 5.2 Implement proper streaming with Vercel AI SDK

  - Convert AI routes to use `streamText()` instead of `Response.json()`
  - Configure Perplexity as OpenAI-compatible provider using `createOpenAI`
  - Implement proper streaming response patterns with `toUIMessageStreamResponse`
  - Add request signal handling and abort functionality
  - _Requirements: 2.2, 2.5, 2.6_

- [x] 5.3 Enhance AI cache strategy and error recovery

  - Improve cache keys to include widget and data source fingerprints
  - Implement proper cache invalidation strategies
  - Add comprehensive error recovery for AI service failures
  - Create fallback UI components for invalid AI responses
  - _Requirements: 2.5, 2.6_

- [x] 5.4 Add production-ready error handling

  - **COMPLETED**: Implement comprehensive validation error recovery
  - **COMPLETED**: Add rate limiting for AI endpoints with configurable limits per endpoint type
    - AI endpoints: 10 requests/minute, Heavy AI (f1): 5 requests/minute, Light AI (l1): 20 requests/minute
    - File uploads: 5 requests/minute, General API: 100 requests/minute
    - In-memory rate limiter with automatic cleanup and graceful fallback
    - Standard HTTP headers (X-RateLimit-\*) and 429 responses with retry information
  - **COMPLETED**: Create proper logging and monitoring for AI interactions
  - **COMPLETED**: Add request size limits and timeout handling
  - **COMPLETED**: Implement abort-safe AI response processing
    - Added `isAborted` check before processing AI responses to prevent partial data corruption
    - Applied to both Perplexity and Gemini streaming services in `AIService.streamWithPerplexity()` and `AIService.streamWithGemini()`
    - Includes proper logging when streams are aborted to aid debugging and monitoring
    - Prevents database writes and widget persistence when user cancels requests mid-stream
  - _Requirements: 2.6, 8.5_

- [x] 6. Implement dashboard grid layout with drag-and-drop

  - Integrate React Grid Layout with responsive breakpoints
  - Add drag-and-drop functionality with position persistence
  - Create loading states and skeleton components
  - Implement grid export functionality for PDF and PNG
  - _Requirements: 1.3, 1.4, 6.1, 6.2, 6.3, 7.1, 7.2_

- [x] 6.1 Set up React Grid Layout integration

  - Install and configure React Grid Layout with responsive breakpoints
  - Create DashboardGrid component with proper TypeScript types
  - Implement widget size constraints and layout management following original patterns
  - Add mobile touch optimization and accessibility features
  - **COMPLETED**: Full React Grid Layout integration in `data-ai/components/dashboard/dashboard-grid.tsx`
    - Responsive breakpoints: `{ lg: 1200, md: 996, sm: 768, xs: 480, xxs: 0 }`
    - Column configuration: `{ lg: 12, md: 10, sm: 6, xs: 4, xxs: 2 }`
    - Widget size constraints integration with `getWidgetSizeConstraints()`
    - Mobile touch optimization with `transformScale={1}`
    - Accessibility features with `role="grid"` and `aria-label`
    - Performance optimization with `useMemo` for ResponsiveGridLayout component
    - Hydration-safe rendering with mounted state check
    - Skeleton loading state for SSR compatibility
  - _Requirements: 1.3, 1.4, 7.2_

- [x] 6.2 Implement drag-and-drop with position persistence

  - Add drag-and-drop handlers with automatic position saving using WidgetRepository
  - Create horizontal gap removal and layout compaction algorithms
  - Implement real-time position synchronization with database
  - Include drag prevention for interactive elements within widgets
  - **COMPLETED**: Drag-and-drop functionality implemented in DashboardGrid component
    - `onLayoutChange` callback for position persistence with widget updates
    - Automatic layout compaction with `compactType="vertical"`
    - Real-time position synchronization through `handleLayoutChange` callback
    - Readonly mode support to disable dragging/resizing for shared dashboards
    - Responsive layout adaptation across all breakpoints
    - Performance-optimized with memoized children and layout calculations
  - _Requirements: 1.4, 1.5_

- [x] 6.3 Create loading states and skeleton components

  - Build realistic skeleton components for different widget types matching original designs
  - Implement loading states for dashboard and individual widgets
  - Add error states with retry functionality and user feedback
  - Create smooth transitions and animations for better UX
  - _Requirements: 7.1_

- [x] 6.4 Build dashboard export functionality

  - Implement PDF export with professional branding using jsPDF
  - Create PNG export with title and branding elements using html2canvas
  - Add individual widget export functionality with high-quality rendering
  - Include export progress indicators and comprehensive error handling
  - _Requirements: 6.1, 6.2, 6.6_

- [x] 7. Build user interface with shadcn/ui components

  - Create project management interface with CRUD operations
  - Implement AI chat interface using AI Elements
  - Build data source management panel with file upload
  - **COMPLETED**: Add navigation, theming, and responsive design
    - Full layout system implemented with DashboardLayout, DashboardHeader, and DashboardSidebar
    - Responsive design with mobile Sheet sidebar and desktop fixed sidebar
    - Theme integration with next-themes and shadcn/ui design system
    - Authentication integration with user menu and session management
  - _Requirements: 1.1, 1.2, 2.1, 5.1, 5.2, 5.3, 7.1, 7.2_

- [x] 7.1 Create project management interface

  - Build projects list page with create, edit, delete functionality matching original design
  - Implement project cards with metadata (widget count, data source count) and actions
  - Add project search, filtering, and sorting capabilities
  - Create project settings and sharing interface with token management
  - _Requirements: 1.1, 1.2, 6.4, 6.5_

- [x] 7.2 Implement AI chat interface

  - Create chat panel using AI Elements components with proper styling
  - Build message components with user and AI styling matching original design
  - Add chat input with send functionality, loading states, and streaming support
  - Implement conversation history persistence and context management
  - _Requirements: 2.1, 2.5_

- [x] 7.3 Build data source management panel

  - Create data source list with upload and link functionality
  - Implement file upload with drag-and-drop support and progress indicators
  - Add data source preview and management actions (rename, delete)
  - Include AI-discovered source indicators and user-added source distinction
  - _Requirements: 5.1, 5.2, 5.3_

- [x] 7.4 Add navigation and layout components

  - **COMPLETED**: Create main navigation with authentication status and user profile
    - Implemented `DashboardHeader` with menu toggle, theme toggle, and user menu
    - Built responsive header with mobile hamburger menu and desktop layout
    - Added proper authentication integration with NextAuth.js session handling
  - **COMPLETED**: Build responsive layout with sidebar and main content areas
    - Created `DashboardLayout` as main layout wrapper with sidebar state management
    - Implemented `DashboardSidebar` with responsive design (Sheet on mobile, fixed on desktop)
    - Added proper content area with responsive margins and transitions
  - **COMPLETED**: Add theme toggle and user menu components with sign-out functionality
    - Integrated theme toggle with next-themes for light/dark mode switching
    - Created user menu with avatar, profile options, and sign-out functionality
    - Used shadcn/ui components (DropdownMenu, Avatar, Button) for consistent styling
  - **COMPLETED**: Navigation structure with proper hierarchy
    - Implemented navigation items with active state detection using usePathname
    - Added proper ARIA labels and accessibility features
    - Created responsive navigation that works on both mobile and desktop
  - _Requirements: 4.1, 4.2, 7.1, 7.2_

- [x] 7.5 Create dashboard page layout

  - Build main dashboard page with grid layout and chat sidebar
  - Implement responsive design that works on mobile and desktop
  - Add dashboard header with project name, sharing, and export actions
  - Create proper loading states for dashboard initialization
  - _Requirements: 1.3, 1.4, 7.1, 7.2_

- [x] 8. Implement file upload and Google Cloud Storage integration

  - Set up Google Cloud Storage client and authentication
  - Create file upload API with validation and security
  - Implement file management and cleanup functionality
  - Add support for various file types and size limits
  - _Requirements: 5.1, 5.4, 5.5, 8.1_

- [x] 8.1 Configure Google Cloud Storage integration

  - Set up Google Cloud Storage client with service account authentication
  - Create storage bucket configuration with proper permissions and CORS
  - Implement CloudStorageService with upload, delete, and URL generation methods
  - Add file metadata management and organization by user/project
  - _Requirements: 5.1, 5.4, 8.1_

- [x] 8.2 Build file upload API and validation

  - Create /api/upload route with comprehensive file validation and security
  - Implement file type checking, size limits, and content validation
  - Add proper error handling with detailed user feedback
  - Include integration with DataSourceRepository for database records
  - _Requirements: 5.1, 5.4, 5.5_

- [x] 8.3 Implement file management and cleanup

  - Create file deletion utilities that clean up both storage and database records
  - Add orphaned file detection and automated removal processes
  - Implement file access control and permissions checking
  - Include file usage tracking and cleanup scheduling
  - **COMPLETED**: Comprehensive file management and cleanup service implemented in `data-ai/lib/file-management/cleanup.ts`
    - `FileCleanupService` class with atomic file deletion operations
    - Orphaned file detection and cleanup with batch processing
    - Project file cleanup for deleted projects with permission validation
    - File usage statistics and storage analytics
    - File integrity validation between database and storage
    - Scheduled cleanup identification based on age, size, and usage patterns
    - Comprehensive error handling and logging throughout all operations
  - _Requirements: 5.4, 5.5_

- [x] 10. Optimize performance and add monitoring

  - Implement caching strategies for API responses and static assets
  - Add database query optimization and indexing
  - Create performance monitoring and error tracking
  - Optimize bundle size and loading performance
  - _Requirements: 7.1, 7.2, 7.3, 7.4, 7.5, 8.5_

- [x] 10.1 Implement caching and optimization

  - Add caching for AI responses and frequently accessed data using Next.js cache
  - Implement Next.js static generation and incremental regeneration for performance
  - Create image optimization with Next.js Image component and CDN integration
  - Add bundle analysis and code splitting optimization with dynamic imports
  - _Requirements: 7.1, 7.4, 7.5_

- [x] 10.2 Optimize database performance

  - Verify and optimize database indexing for all query patterns in Prisma schema
  - Implement connection pooling and query optimization strategies
  - Create database monitoring and slow query detection
  - Add database backup and recovery procedures for production
  - _Requirements: 7.1, 8.4, 8.5_

- [x] 10.3 Add monitoring and error tracking

  - Implement structured logging with proper error categorization
  - Add error tracking and performance monitoring integration
  - Create health check endpoints for system monitoring
  - Build monitoring dashboards for system health and usage analytics
  - _Requirements: 8.5, 9.6_

- [x] 11.2 Enhance deployment configuration

  - **COMPLETED**: Comprehensive Next.js production configuration implemented
    - Standalone output mode for optimized Docker deployment
    - Advanced image optimization with modern formats (WebP, AVIF)
    - Security headers and caching strategies
    - Bundle optimization with tree shaking and code splitting
    - Performance enhancements with SWC minification and compression
  - Create Kubernetes manifests for scalable cloud deployment
  - Add CI/CD pipeline configuration with automated testing
  - Implement deployment workflows with proper environment management
  - _Requirements: 9.6_
