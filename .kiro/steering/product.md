# Product Overview

## PerplexiGrid

PerplexiGrid is an AI-powered analytics platform that enables rapid dashboard creation by combining user data sources with live web search capabilities. Built as a Perplexity Sonar API wrapper, it transforms natural language queries into interactive dashboards instantly.

### Core Value Proposition
- **Natural Language Interface**: Users describe what they want to visualize, AI generates appropriate dashboards
- **Live Data Integration**: Combines user-uploaded data with real-time web search results via Perplexity Sonar API
- **Comprehensive Visualizations**: 25+ widget types including charts, KPIs, tables, maps, and media widgets
- **Collaborative Workflow**: Chat-based refinement of dashboards with context-aware AI responses

### Key Features
- AI-powered dashboard generation using Perplexity Sonar API (f1, r1, r2, l1 modes)
- Drag-and-drop grid layout with automatic saving
- Multiple data source support (file uploads, URLs, AI-discovered sources)
- Export capabilities (PDF, PNG, shareable links)
- Theme presets with live preview
- Real-time collaboration (planned)

## Data-AI Project

The `data-ai/` directory contains a Next.js 15 application that serves as the modern reimplementation of PerplexiGrid, leveraging shadcn/ui components and Google Cloud services for enhanced performance and maintainability.

### Migration Goals
- Preserve all core PerplexiGrid functionality
- Modernize tech stack (Next.js 15, shadcn/ui, Google Cloud)
- Improve performance and developer experience
- Maintain compatibility with Perplexity Sonar API integration patterns