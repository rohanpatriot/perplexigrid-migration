# Implementation Plan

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

- [ ]\* 2.5 Write unit tests for repository layer

  - Create test utilities and database setup
  - Write comprehensive tests for all repository methods
  - Add integration tests for API routes
  - Include error handling and edge case testing
  - _Requirements: 9.4_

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

- [ ]\* 3.5 Write tests for AI integration

  - Create mock AI services for testing
  - Write unit tests for prompt generation and response parsing
  - Add integration tests for AI API routes
  - Include error handling and fallback testing
  - _Requirements: 9.4_

- [ ] 4. Create widget system with Apache ECharts integration

  - Build widget factory pattern with type-safe rendering
  - Implement all 21+ widget types using shadcn/ui and Apache ECharts
  - Create widget wrapper components with context menus and actions
  - Add theming support and responsive design
  - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.6_

- [ ] 4.1 Build widget factory and base components

  - Create WidgetFactory with type-safe widget rendering based on original patterns
  - Implement WidgetWrapper with context menu (edit, delete, reference, export) and actions
  - Build error boundaries for widget error handling with fallback UI
  - Add widget size constraints and validation following original specifications
  - _Requirements: 3.1, 3.6_

- [ ] 4.2 Implement basic chart widgets using Apache ECharts

  - Create LineChart, BarChart, PieChart, AreaChart, PlotChart widgets
  - Add dynamic ECharts loading with lazy imports for performance
  - Implement theme integration with light/dark mode support
  - Include responsive design and mobile touch optimization
  - _Requirements: 3.1, 3.3, 7.2_

- [ ] 4.3 Implement advanced chart widgets

  - Build Histogram, ScatterPlot, BoxPlot widgets with statistical data handling
  - Create HeatMap, WordCloud, BubbleChart, TreeMap widgets for complex visualizations
  - Add proper data transformation and validation for each widget type
  - Include interactive features and tooltip customization
  - _Requirements: 3.1, 3.3, 7.2_

- [ ] 4.4 Create metric and data display widgets

  - Implement KPI, StatsCard, Progress, Gauge widgets using shadcn/ui components
  - Build Table widget with virtual scrolling, sorting, and filtering
  - Create Text, SmallText, Image, Timeline, Map widgets for content display
  - Add proper data validation and error handling for all widget types
  - _Requirements: 3.1, 3.3_

- [ ] 4.5 Add widget theming and customization

  - Implement comprehensive light/dark theme support for all widgets
  - Create theme context and provider components with persistence
  - Add widget-specific styling and customization options
  - Include theme switching with smooth transitions
  - _Requirements: 3.3, 7.2_

- [ ]\* 4.5 Write tests for widget system

  - Create widget testing utilities and mock data
  - Write unit tests for all widget types
  - Add integration tests for widget factory
  - Include theme and responsive design testing
  - _Requirements: 9.4_

- [ ] 5. Implement dashboard grid layout with drag-and-drop

  - Integrate React Grid Layout with responsive breakpoints
  - Add drag-and-drop functionality with position persistence
  - Create loading states and skeleton components
  - Implement grid export functionality for PDF and PNG
  - _Requirements: 1.3, 1.4, 6.1, 6.2, 6.3, 7.1, 7.2_

- [ ] 5.1 Set up React Grid Layout integration

  - Install and configure React Grid Layout with responsive breakpoints
  - Create DashboardGrid component with proper TypeScript types
  - Implement widget size constraints and layout management following original patterns
  - Add mobile touch optimization and accessibility features
  - _Requirements: 1.3, 1.4, 7.2_

- [ ] 5.2 Implement drag-and-drop with position persistence

  - Add drag-and-drop handlers with automatic position saving using WidgetRepository
  - Create horizontal gap removal and layout compaction algorithms
  - Implement real-time position synchronization with database
  - Include drag prevention for interactive elements within widgets
  - _Requirements: 1.4, 1.5_

- [ ] 5.3 Create loading states and skeleton components

  - Build realistic skeleton components for different widget types matching original designs
  - Implement loading states for dashboard and individual widgets
  - Add error states with retry functionality and user feedback
  - Create smooth transitions and animations for better UX
  - _Requirements: 7.1_

- [ ] 5.4 Build dashboard export functionality

  - Implement PDF export with professional branding using jsPDF
  - Create PNG export with title and branding elements using html2canvas
  - Add individual widget export functionality with high-quality rendering
  - Include export progress indicators and comprehensive error handling
  - _Requirements: 6.1, 6.2, 6.6_

- [ ]\* 5.5 Write tests for grid layout system

  - Create grid layout testing utilities
  - Write tests for drag-and-drop functionality
  - Add export functionality testing
  - Include responsive design and accessibility testing
  - _Requirements: 9.4_

- [ ] 6. Build user interface with shadcn/ui components

  - Create project management interface with CRUD operations
  - Implement AI chat interface using AI Elements
  - Build data source management panel with file upload
  - Add navigation, theming, and responsive design
  - _Requirements: 1.1, 1.2, 2.1, 5.1, 5.2, 5.3, 7.1, 7.2_

- [ ] 6.1 Create project management interface

  - Build projects list page with create, edit, delete functionality matching original design
  - Implement project cards with metadata (widget count, data source count) and actions
  - Add project search, filtering, and sorting capabilities
  - Create project settings and sharing interface with token management
  - _Requirements: 1.1, 1.2, 6.4, 6.5_

- [ ] 6.2 Implement AI chat interface

  - Create chat panel using AI Elements components with proper styling
  - Build message components with user and AI styling matching original design
  - Add chat input with send functionality, loading states, and streaming support
  - Implement conversation history persistence and context management
  - _Requirements: 2.1, 2.5_

- [ ] 6.3 Build data source management panel

  - Create data source list with upload and link functionality
  - Implement file upload with drag-and-drop support and progress indicators
  - Add data source preview and management actions (rename, delete)
  - Include AI-discovered source indicators and user-added source distinction
  - _Requirements: 5.1, 5.2, 5.3_

- [ ] 6.4 Add navigation and layout components

  - Create main navigation with authentication status and user profile
  - Build responsive layout with sidebar and main content areas
  - Implement breadcrumbs and page headers with proper hierarchy
  - Add theme toggle and user menu components with sign-out functionality
  - _Requirements: 4.1, 4.2, 7.1, 7.2_

- [ ] 6.5 Create dashboard page layout

  - Build main dashboard page with grid layout and chat sidebar
  - Implement responsive design that works on mobile and desktop
  - Add dashboard header with project name, sharing, and export actions
  - Create proper loading states for dashboard initialization
  - _Requirements: 1.3, 1.4, 7.1, 7.2_

- [ ]\* 6.5 Write tests for UI components

  - Create component testing utilities with React Testing Library
  - Write tests for all major UI components
  - Add user interaction and accessibility testing
  - Include responsive design testing
  - _Requirements: 9.4_

- [ ] 7. Implement file upload and Google Cloud Storage integration

  - Set up Google Cloud Storage client and authentication
  - Create file upload API with validation and security
  - Implement file management and cleanup functionality
  - Add support for various file types and size limits
  - _Requirements: 5.1, 5.4, 5.5, 8.1_

- [ ] 7.1 Configure Google Cloud Storage integration

  - Set up Google Cloud Storage client with service account authentication
  - Create storage bucket configuration with proper permissions and CORS
  - Implement CloudStorageService with upload, delete, and URL generation methods
  - Add file metadata management and organization by user/project
  - _Requirements: 5.1, 5.4, 8.1_

- [ ] 7.2 Build file upload API and validation

  - Create /api/upload route with comprehensive file validation and security
  - Implement file type checking, size limits, and content validation
  - Add proper error handling with detailed user feedback
  - Include integration with DataSourceRepository for database records
  - _Requirements: 5.1, 5.4, 5.5_

- [ ] 7.3 Implement file management and cleanup

  - Create file deletion utilities that clean up both storage and database records
  - Add orphaned file detection and automated removal processes
  - Implement file access control and permissions checking
  - Include file usage tracking and cleanup scheduling
  - _Requirements: 5.4, 5.5_

- [ ]\* 7.4 Write tests for file upload system

  - Create file upload testing utilities with mock storage
  - Write tests for file validation and security
  - Add integration tests for storage operations
  - Include error handling and edge case testing
  - _Requirements: 9.4_

- [ ] 8. Add sharing and collaboration features

  - Implement project sharing with token-based access
  - Create readonly dashboard view for shared projects
  - Add email-based collaboration invitations
  - Build sharing management interface
  - _Requirements: 6.4, 6.5, 4.3_

- [ ] 8.1 Implement project sharing system

  - Create share token generation and validation using ProjectShare model
  - Build /api/shared/[token] routes for shared project access
  - Implement readonly dashboard rendering with disabled editing features
  - Add share link management with expiration and permission controls
  - _Requirements: 6.4, 6.5_

- [ ] 8.2 Create collaboration invitation system

  - Build email-based invitation functionality with proper templates
  - Implement invitation acceptance flow and user onboarding
  - Add collaboration permission management (view/edit permissions)
  - Create invitation tracking and management interface
  - _Requirements: 4.3, 6.5_

- [ ] 8.3 Build sharing management interface

  - Create sharing settings panel in project interface with modal dialogs
  - Implement share link generation, copying, and QR code display
  - Add collaborator management with permission controls
  - Include sharing analytics and usage tracking dashboard
  - _Requirements: 6.4, 6.5_

- [ ]\* 8.4 Write tests for sharing system

  - Create sharing functionality testing utilities
  - Write tests for token generation and validation
  - Add collaboration workflow testing
  - Include security and permission testing
  - _Requirements: 9.4_

- [ ] 9. Optimize performance and add monitoring

  - Implement caching strategies for API responses and static assets
  - Add database query optimization and indexing
  - Create performance monitoring and error tracking
  - Optimize bundle size and loading performance
  - _Requirements: 7.1, 7.2, 7.3, 7.4, 7.5, 8.5_

- [ ] 9.1 Implement caching and optimization

  - Add caching for AI responses and frequently accessed data using Next.js cache
  - Implement Next.js static generation and incremental regeneration for performance
  - Create image optimization with Next.js Image component and CDN integration
  - Add bundle analysis and code splitting optimization with dynamic imports
  - _Requirements: 7.1, 7.4, 7.5_

- [ ] 9.2 Optimize database performance

  - Verify and optimize database indexing for all query patterns in Prisma schema
  - Implement connection pooling and query optimization strategies
  - Create database monitoring and slow query detection
  - Add database backup and recovery procedures for production
  - _Requirements: 7.1, 8.4, 8.5_

- [ ] 9.3 Add monitoring and error tracking

  - Implement structured logging with proper error categorization
  - Add error tracking and performance monitoring integration
  - Create health check endpoints for system monitoring
  - Build monitoring dashboards for system health and usage analytics
  - _Requirements: 8.5, 9.6_

- [ ]\* 9.4 Write comprehensive test suite

  - Create end-to-end tests with Playwright for critical user flows
  - Add performance testing and load testing
  - Implement accessibility testing and compliance checking
  - Create test automation and continuous integration
  - _Requirements: 9.4_

- [ ] 10. Create documentation and deployment configuration

  - Write comprehensive API documentation and user guides
  - Enhance deployment scripts and Docker configuration
  - Build development environment setup documentation
  - Add migration guides and troubleshooting documentation
  - _Requirements: 9.5, 9.6_

- [ ] 10.1 Write API and user documentation

  - Create comprehensive API documentation with request/response examples
  - Build user guides for dashboard creation, AI interaction, and management
  - Write developer documentation for extending the widget system
  - Add troubleshooting guides and FAQ for common issues
  - _Requirements: 9.5, 9.6_

- [ ] 10.2 Enhance deployment configuration

  - Improve Docker configuration for production deployment optimization
  - Create Kubernetes manifests for scalable cloud deployment
  - Add CI/CD pipeline configuration with automated testing
  - Implement deployment workflows with proper environment management
  - _Requirements: 9.6_

- [ ] 10.3 Build development environment setup

  - Create comprehensive development setup documentation with prerequisites
  - Add environment variable templates and configuration guides
  - Build database seeding scripts with sample data for testing
  - Create development tools and utilities for easier onboarding
  - _Requirements: 9.5, 9.6_

- [ ] 10.4 Create migration and maintenance documentation
  - Write migration guides from original PerplexiGrid with data transfer procedures
  - Create database migration and backup procedures for production
  - Add system maintenance guides and monitoring best practices
  - Build troubleshooting and debugging documentation with common solutions
  - _Requirements: 9.5, 9.6_
