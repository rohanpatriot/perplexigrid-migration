---
title: PerplexiGrid Migration – Requirements
specId: perplexigrid-migration
phase: requirements
status: in-progress
owners:
  - huntsyea
lastUpdated: 2025-03-10
tags:
  - migration
  - dashboards
  - ai
---

# PerplexiGrid Migration Requirements

## Introduction

This document outlines the requirements for rebuilding PerplexiGrid inside the `data-ai/` directory using modern Next.js 15, shadcn/ui, and Google Cloud services while preserving every core capability from the original system. The goal is to create a production-ready, maintainable reimplementation that matches PerplexiGrid's functionality but leverages the new technology stack.

## Scope

- Google-authenticated Next.js 15 dashboard experience in `data-ai/`.
- AI-assisted widget creation, editing, and validation that matches legacy behavior.
- Support for 21+ widget types, data sources (uploads & links), exports, and sharing foundations.
- Infrastructure alignment with Google Cloud SQL, Cloud Storage, and Vertex AI fallback.

## Out of Scope (Track in `future.md`)

- Real-time collaboration and multi-user editing.
- External connector integrations beyond file/url sources.
- Automated performance dashboards and advanced analytics not present in legacy.

## Requirements

### Requirement 1: Core Dashboard System

**User Story:** As a user, I want to create and manage interactive dashboards with AI assistance, so that I can visualize and analyze data effectively.

#### Acceptance Criteria

1. WHEN a user creates a new project THEN the system SHALL create a dashboard with AI chat interface
2. WHEN a user sends a natural language query THEN the system SHALL generate appropriate widgets using AI
3. WHEN widgets are created THEN they SHALL be displayed in a responsive grid layout
4. WHEN a user drags widgets THEN their positions SHALL be saved automatically
5. WHEN a user accesses a project THEN all widgets and chat history SHALL be restored

### Requirement 2: AI Integration System

**User Story:** As a user, I want to interact with AI using natural language to create and modify dashboards, so that I can build visualizations without technical knowledge.

#### Acceptance Criteria

1. WHEN a user sends an initial request THEN the system SHALL use Perplexity Sonar f1 mode for comprehensive generation
2. WHEN a user sends follow-up requests THEN the system SHALL use r1 mode for context-aware updates
3. WHEN a user references a specific widget THEN the system SHALL use r2 mode for focused editing
4. WHEN performance is critical THEN the system SHALL use l1 mode for lightweight responses
5. WHEN AI responses are received THEN they SHALL be validated against widget schemas before rendering
6. WHEN AI fails to respond THEN the system SHALL provide graceful fallback with error messages

### Requirement 3: Widget System

**User Story:** As a user, I want access to comprehensive visualization types, so that I can represent my data in the most appropriate format.

#### Acceptance Criteria

1. WHEN creating visualizations THEN the system SHALL support 21+ widget types including charts, metrics, and data displays
2. WHEN rendering charts THEN the system SHALL use Apache ECharts with dynamic imports
3. WHEN widgets are displayed THEN they SHALL support light/dark themes automatically
4. WHEN users interact with widgets THEN they SHALL provide context menus with edit, delete, reference, and export options
5. WHEN widgets are edited THEN changes SHALL be saved immediately to the database
6. WHEN widget data is invalid THEN error boundaries SHALL display fallback UI

### Requirement 4: Authentication and Security

**User Story:** As a user, I want secure authentication with Google, so that my dashboards are protected and accessible only to me and authorized collaborators.

#### Acceptance Criteria

1. WHEN a user visits the application THEN they SHALL be prompted to sign in with Google
2. WHEN authentication succeeds THEN the user SHALL be redirected to their projects dashboard
3. WHEN accessing protected resources THEN the system SHALL verify user permissions
4. WHEN users are unauthorized THEN they SHALL be redirected to the login page
5. WHEN sessions expire THEN users SHALL be automatically re-authenticated
6. WHEN sharing projects THEN access SHALL be controlled by email-based permissions

### Requirement 5: Data Management

**User Story:** As a user, I want to upload files and connect external data sources, so that I can visualize my own data in dashboards.

#### Acceptance Criteria

1. WHEN users upload files THEN they SHALL be stored securely in Google Cloud Storage
2. WHEN users provide URLs THEN they SHALL be validated and stored as link data sources
3. WHEN AI discovers data sources THEN they SHALL be marked as AI-discovered for user awareness
4. WHEN data sources are deleted THEN associated storage SHALL be cleaned up automatically
5. WHEN data sources are large THEN they SHALL be truncated appropriately for AI processing
6. WHEN future connectors are added THEN the system SHALL support Fivetran integration patterns

### Requirement 6: Export and Sharing

**User Story:** As a user, I want to export dashboards and share them with others, so that I can present insights and collaborate beyond the platform.

#### Acceptance Criteria

1. WHEN users export dashboards THEN they SHALL be available as PDF and PNG formats
2. WHEN exports are generated THEN they SHALL include professional branding and titles
3. WHEN users create share links THEN they SHALL provide read-only access to dashboards
4. WHEN users create share links THEN they SHALL provide read-only access to dashboards
5. WHEN shared dashboards are accessed THEN they SHALL disable editing capabilities
6. WHEN individual widgets are exported THEN they SHALL be saved as high-quality PNG images
7. WHEN exports fail THEN users SHALL receive clear error messages with retry options

### Requirement 7: Performance and Scalability

**User Story:** As a user, I want fast, responsive dashboards that work well on all devices, so that I can access my data anywhere.

#### Acceptance Criteria

1. WHEN dashboards load THEN they SHALL display within 2 seconds on desktop
2. WHEN on mobile devices THEN the interface SHALL adapt to touch interactions
3. WHEN dashboards have many widgets THEN they SHALL use virtual scrolling for performance
4. WHEN AI requests are made THEN responses SHALL be cached appropriately
5. WHEN images are loaded THEN they SHALL be optimized for web delivery
6. WHEN database queries are executed THEN they SHALL use proper indexing for speed

### Requirement 8: Database and Infrastructure

**User Story:** As a system administrator, I want reliable data storage and infrastructure, so that user data is safe and the system is maintainable.

#### Acceptance Criteria

1. WHEN data is stored THEN it SHALL use Google Cloud SQL with Prisma ORM
2. WHEN database schemas are updated THEN migrations SHALL be versioned and reversible
3. WHEN users access data THEN row-level security SHALL ensure proper isolation
4. WHEN backups are needed THEN they SHALL be automated and regularly tested
5. WHEN the system scales THEN it SHALL handle increased load gracefully
6. WHEN errors occur THEN they SHALL be logged with structured monitoring

### Requirement 9: Developer Experience

**User Story:** As a developer, I want maintainable, well-documented code, so that I can extend and modify the system effectively.

#### Acceptance Criteria

1. WHEN code is written THEN it SHALL follow TypeScript-first patterns with full type safety
2. WHEN components are created THEN they SHALL use shadcn/ui design system consistently
3. WHEN APIs are implemented THEN they SHALL include comprehensive error handling
4. WHEN tests are written THEN they SHALL cover critical functionality with unit and integration tests
5. WHEN documentation is created THEN it SHALL include setup, deployment, and API references
6. WHEN the system is deployed THEN it SHALL include environment configuration examples
