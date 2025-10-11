---
title: PerplexiGrid Migration – Future Improvements
specId: perplexigrid-migration
phase: roadmap
status: proposed
owners:
  - huntsyea
lastUpdated: 2025-03-10
tags:
  - roadmap
  - enhancements
---

# Future Improvements

## Usage

Track enhancements that extend beyond parity requirements. When items graduate into committed work, move them into `tasks.md` with linked requirements or create new specs.

## High Priority

- [ ] **Add comprehensive test suite** - React Testing Library setup for DashboardGrid, useWidgetPositions hook, and export functionality (Reference: Task 6 audit findings)

- [ ] **Integrate toast notifications** - Replace console logging with Sonner toasts in `use-widget-positions.ts`, `widget-wrapper.tsx`, and `dashboard-export.ts` (Reference: Sonner already installed)

## Medium Priority

- [ ] **Performance monitoring** - Add metrics collection for large dashboards (50+ widgets) and implement virtual scrolling (Reference: React Grid Layout performance patterns)

- [ ] **Enhanced export features** - Batch widget export, export templates, and progressive export for large dashboards (Reference: Current basic export in `dashboard-export.ts`)

- [ ] **Offline support** - Position caching with IndexedDB and service worker integration (Reference: Current auto-save implementation)

## Low Priority

- [ ] **Advanced grid features** - Multi-select drag, widget grouping, layout templates (Reference: React Grid Layout advanced features)

- [ ] **Accessibility enhancements** - Keyboard-only navigation, screen reader drag announcements (Reference: Current basic ARIA implementation)

- [ ] **Developer experience** - Grid debugging overlay, performance profiler integration (Reference: Current development workflow)

## Technical Debt

- [ ] **Enhanced error boundaries** - Granular error recovery with retry mechanisms (Reference: Current WidgetErrorBoundary)

- [ ] **Runtime type validation** - Zod schemas for widget data validation (Reference: Current TypeScript interfaces)

- [ ] **Bundle optimization** - Advanced code splitting and preloading strategies (Reference: Current lazy loading implementation)
[ ] 9. Add sharing and collaboration features

  - Implement project sharing with token-based access
  - Create readonly dashboard view for shared projects
  - Add email-based collaboration invitations
  - Build sharing management interface
  - _Requirements: 6.4, 6.5, 4.3_

- [ ] 9.1 Implement project sharing system

  - Create share token generation and validation using ProjectShare model
  - Build /api/shared/[token] routes for shared project access
  - Implement readonly dashboard rendering with disabled editing features
  - Add share link management with expiration and permission controls
  - _Requirements: 6.4, 6.5_

- [ ] 9.2 Create collaboration invitation system

  - Build email-based invitation functionality with proper templates
  - Implement invitation acceptance flow and user onboarding
  - Add collaboration permission management (view/edit permissions)
  - Create invitation tracking and management interface
  - _Requirements: 4.3, 6.5_

- [ ] 9.3 Build sharing management interface

  - Create sharing settings panel in project interface with modal dialogs
  - Implement share link generation, copying, and QR code display
  - Add collaborator management with permission controls
  - Include sharing analytics and usage tracking dashboard
  - _Requirements: 6.4, 6.5_

- [ ]\* 9.4 Write tests for sharing system

  - Create sharing functionality testing utilities
  - Write tests for token generation and validation
  - Add collaboration workflow testing
  - Include security and permission testing
  - _Requirements: 9.4_
