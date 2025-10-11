---
title: PerplexiGrid Migration – Design
specId: perplexigrid-migration
phase: design
status: in-progress
owners:
  - huntsyea
lastUpdated: 2025-03-10
tags:
  - design
  - architecture
  - migration
---

# PerplexiGrid Migration Design Document

## Overview

This document outlines the technical design for rebuilding PerplexiGrid using Next.js 15, shadcn/ui, Google Cloud services, and the Vercel AI SDK. The design preserves all core functionality while modernizing the technology stack and improving maintainability.

## Scope & Goals

- Mirror legacy PerplexiGrid behavior while upgrading architecture and tooling.
- Enforce AI validation workflows and server-side caching strategies.
- Provide modular widget rendering and export surfaces ready for future collaboration features.

## Architecture

### System Architecture Overview

```mermaid
graph TB
    subgraph "Frontend (Next.js 15)"
        UI[shadcn/ui Components]
        AI[Vercel AI SDK]
        Grid[React Grid Layout]
        Charts[Apache ECharts]
    end
    
    subgraph "Backend (Next.js API Routes)"
        Auth[NextAuth.js]
        API[API Routes]
        Actions[Server Actions]
    end
    
    subgraph "Google Cloud Services"
        SQL[(Cloud SQL PostgreSQL)]
        Storage[Cloud Storage]
        Vertex[Vertex AI Gemini]
    end
    
    subgraph "External Services"
        Perplexity[Perplexity Sonar API]
        Vercel[Vercel Hosting]
    end
    
    UI --> API
    AI --> Actions
    Auth --> SQL
    API --> SQL
    Actions --> Perplexity
    Actions --> Vertex
    Storage --> SQL
    
    classDef frontend fill:#e1f5fe
    classDef backend fill:#f3e5f5
    classDef cloud fill:#e8f5e8
    classDef external fill:#fff3e0
    
    class UI,AI,Grid,Charts frontend
    class Auth,API,Actions backend
    class SQL,Storage,Vertex cloud
    class Perplexity,Vercel external
```

### Technology Stack Migration

| Component | Original | New | Rationale |
|-----------|----------|-----|-----------|
| **Frontend Framework** | React 19 + Vite | Next.js 15 App Router | Better SSR, built-in API routes, improved DX |
| **UI Library** | Material-UI 7.1 | shadcn/ui + Radix | Modern design system, better customization |
| **Charts** | ECharts 5.6 | Apache ECharts (dynamic) | Same library, optimized loading |
| **Database** | Supabase PostgreSQL | Google Cloud SQL + Prisma | Google Cloud integration, better ORM |
| **Authentication** | Supabase Auth | NextAuth.js | Google Workspace integration |
| **AI Integration** | Supabase Edge Functions | Next.js API Routes + Vercel AI SDK | Better streaming, integrated tooling |
| **File Storage** | Supabase Storage | Google Cloud Storage | Consistent Google Cloud ecosystem |
| **Real-time** | Supabase Realtime | *(Removed per requirements)* | Simplified architecture |

## Components and Interfaces

### Frontend Component Architecture

```typescript
// App structure following Next.js 15 patterns
app/
├── (auth)/
│   ├── login/
│   │   └── page.tsx                 // Login page with Google OAuth
│   └── layout.tsx                   // Auth layout wrapper
├── (dashboard)/
│   ├── projects/
│   │   ├── page.tsx                 // Projects list page
│   │   └── [id]/
│   │       └── page.tsx             // Individual project dashboard
│   ├── shared/
│   │   └── [token]/
│   │       └── page.tsx             // Shared dashboard view (readonly)
│   └── layout.tsx                   // Dashboard layout with navigation
├── api/
│   ├── auth/
│   │   └── [...nextauth]/
│   │       └── route.ts             // NextAuth configuration
│   ├── ai/
│   │   ├── sonar/
│   │   │   └── [mode]/
│   │   │       └── route.ts         // Perplexity Sonar API integration
│   │   └── gemini/
│   │       └── route.ts             // Vertex AI Gemini integration
│   ├── projects/
│   │   ├── route.ts                 // Projects CRUD
│   │   └── [id]/
│   │       ├── route.ts             // Individual project operations
│   │       ├── widgets/
│   │       │   └── route.ts         // Widget management
│   │       ├── datasources/
│   │       │   └── route.ts         // Data source management
│   │       └── messages/
│   │           └── route.ts         // Chat message handling
│   └── upload/
│       └── route.ts                 // File upload to Google Cloud Storage
├── globals.css                      // Tailwind CSS imports
└── layout.tsx                       // Root layout with providers
```

### Core Component Interfaces

```typescript
// Project management interfaces
interface Project {
  id: string;
  name: string;
  description?: string;
  userId: string;
  sourcesCount: number;
  widgetsCount: number;
  theme: string;
  sharedWith: string[];
  createdAt: Date;
  updatedAt: Date;
}

// Widget system interfaces
interface Widget {
  id: string;
  projectId: string;
  name: string;
  type: WidgetType;
  data: WidgetData;
  position: number;
  gridPosition?: {
    x: number;
    y: number;
    w: number;
    h: number;
  };
  createdAt: Date;
  updatedAt: Date;
}

// AI integration interfaces
interface AIRequest {
  mode: 'f1' | 'l1' | 'r1' | 'r2';
  query: string;
  projectId: string;
  context?: {
    chatHistory: Message[];
    currentWidgets: Widget[];
    dataSources: DataSource[];
    referencedWidget?: Widget;
  };
}

interface AIResponse {
  message: string;
  widgets: WidgetData[];
  sources: DataSourceData[];
  mode: string;
}
```

### Widget Factory System

```typescript
// Type-safe widget factory using shadcn/ui components
interface WidgetTypeMap {
  LineChart: LineChartData;
  BarChart: BarChartData;
  PieChart: PieChartData;
  KPI: KPIData;
  Table: TableData;
  // ... 16+ more widget types
}

type WidgetType = keyof WidgetTypeMap;

// Dynamic widget rendering with error boundaries
export function WidgetFactory<T extends WidgetType>({
  type,
  data,
  id,
  onEdit,
  onDelete,
  onReference,
  readonly = false
}: {
  type: T;
  data: WidgetTypeMap[T];
  id: string;
  onEdit?: () => void;
  onDelete?: () => void;
  onReference?: (id: string) => void;
  readonly?: boolean;
}): React.ReactElement {
  const WidgetComponent = widgetRegistry[type];
  
  return (
    <ErrorBoundary fallback={<WidgetErrorFallback />}>
      <WidgetWrapper
        id={id}
        title={data.title}
        onEdit={onEdit}
        onDelete={onDelete}
        onReference={onReference}
        readonly={readonly}
      >
        <WidgetComponent data={data} />
      </WidgetWrapper>
    </ErrorBoundary>
  );
}
```

## Data Models

### Database Schema (Prisma)

```prisma
// prisma/schema.prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

model User {
  id        String   @id @default(cuid())
  email     String   @unique
  name      String?
  image     String?
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
  
  projects Project[]
  
  @@map("users")
}

model Project {
  id           String   @id @default(cuid())
  name         String
  description  String?
  userId       String
  sourcesCount Int      @default(0)
  widgetsCount Int      @default(0)
  theme        String   @default("default")
  sharedWith   String[] @default([])
  createdAt    DateTime @default(now())
  updatedAt    DateTime @updatedAt
  
  user        User         @relation(fields: [userId], references: [id], onDelete: Cascade)
  widgets     Widget[]
  dataSources DataSource[]
  messages    Message[]
  shares      ProjectShare[]
  
  @@index([userId])
  @@index([createdAt])
  @@map("projects")
}

model Widget {
  id        String   @id @default(cuid())
  projectId String
  name      String
  type      String
  data      Json
  position  Int
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
  
  project Project @relation(fields: [projectId], references: [id], onDelete: Cascade)
  
  @@index([projectId, position])
  @@map("widgets")
}

model DataSource {
  id          String   @id @default(cuid())
  projectId   String
  name        String
  path        String
  isLink      Boolean  @default(false)
  addedByAI   Boolean  @default(false)
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt
  
  project Project @relation(fields: [projectId], references: [id], onDelete: Cascade)
  
  @@index([projectId])
  @@map("data_sources")
}

model Message {
  id        String   @id @default(cuid())
  projectId String
  content   String
  fromUser  Boolean
  createdAt DateTime @default(now())
  
  project Project @relation(fields: [projectId], references: [id], onDelete: Cascade)
  
  @@index([projectId, createdAt])
  @@map("messages")
}

model ProjectShare {
  id         String    @id @default(cuid())
  projectId  String    @unique
  shareToken String    @unique @default(cuid())
  permission String    @default("view")
  expiresAt  DateTime?
  createdAt  DateTime  @default(now())
  
  project Project @relation(fields: [projectId], references: [id], onDelete: Cascade)
  
  @@index([shareToken])
  @@map("project_shares")
}
```

### Data Access Layer

```typescript
// lib/db.ts - Database client and utilities (IMPLEMENTED)
import { PrismaClient } from '@prisma/client'

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined
}

export const prisma = globalForPrisma.prisma ?? new PrismaClient()

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma

// Implementation Notes:
// - Uses global instance pattern to prevent multiple Prisma Client instances in development
// - Follows Next.js best practices for database client management
// - Compatible with serverless environments and hot reloading
// - Ready for extension with Prisma Accelerate or Optimize when needed

// lib/repositories/base.ts - Base repository class (IMPLEMENTED)
export abstract class BaseRepository {
  protected static prisma = prisma;

  /**
   * Handle database errors with consistent error messages
   */
  protected static handleError(error: unknown, operation: string): never {
    console.error(`Database error during ${operation}:`, error);
    
    if (error instanceof Error) {
      throw new Error(`${operation} failed: ${error.message}`);
    }
    
    throw new Error(`${operation} failed: Unknown error`);
  }

  /**
   * Validate that a user ID is provided for user-scoped operations
   */
  protected static validateUserId(userId: string | undefined): asserts userId is string {
    if (!userId) {
      throw new Error('User ID is required for this operation');
    }
  }

  /**
   * Validate that a project ID is provided for project-scoped operations
   */
  protected static validateProjectId(projectId: string | undefined): asserts projectId is string {
    if (!projectId) {
      throw new Error('Project ID is required for this operation');
    }
  }
}

// lib/repositories/projects.ts - Repository pattern for data access
export class ProjectRepository extends BaseRepository {
  static async findByUserId(userId: string): Promise<Project[]> {
    try {
      this.validateUserId(userId);
      
      return await this.prisma.project.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        include: {
          _count: {
            select: {
              widgets: true,
              dataSources: true,
            },
          },
        },
      });
    } catch (error) {
      this.handleError(error, 'Find projects by user ID');
    }
  }

  static async create(data: {
    name: string;
    description?: string;
    userId: string;
  }): Promise<Project> {
    try {
      this.validateUserId(data.userId);
      
      return await this.prisma.project.create({
        data,
      });
    } catch (error) {
      this.handleError(error, 'Create project');
    }
  }

  static async findByIdAndUserId(
    id: string,
    userId: string
  ): Promise<Project | null> {
    try {
      this.validateUserId(userId);
      this.validateProjectId(id);
      
      return await this.prisma.project.findFirst({
        where: { id, userId },
        include: {
          widgets: {
            orderBy: { position: 'asc' },
          },
          dataSources: {
            orderBy: { createdAt: 'desc' },
          },
          messages: {
            orderBy: { createdAt: 'asc' },
          },
        },
      });
    } catch (error) {
      this.handleError(error, 'Find project by ID and user ID');
    }
  }
}
```

## Error Handling

### Error Boundary System

```typescript
// components/error-boundary.tsx
'use client';

import React from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { AlertTriangle, RefreshCw } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
  error?: Error;
}

export class ErrorBoundary extends React.Component<
  React.PropsWithChildren<{}>,
  ErrorBoundaryState
> {
  constructor(props: React.PropsWithChildren<{}>) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error('Error boundary caught an error:', error, errorInfo);
    
    // Log to monitoring service
    if (process.env.NODE_ENV === 'production') {
      // logErrorToService(error, errorInfo);
    }
  }

  render() {
    if (this.state.hasError) {
      return (
        <Card className="w-full max-w-md mx-auto">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-destructive">
              <AlertTriangle className="h-5 w-5" />
              Something went wrong
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm text-muted-foreground">
              An unexpected error occurred. Please try refreshing the page.
            </p>
            <Button
              onClick={() => window.location.reload()}
              className="w-full"
            >
              <RefreshCw className="h-4 w-4 mr-2" />
              Refresh Page
            </Button>
          </CardContent>
        </Card>
      );
    }

    return this.props.children;
  }
}

// Widget-specific error fallback
export function WidgetErrorFallback({ error }: { error?: Error }) {
  return (
    <Card className="h-full flex items-center justify-center">
      <CardContent className="text-center">
        <AlertTriangle className="h-8 w-8 text-destructive mx-auto mb-2" />
        <p className="text-sm text-muted-foreground">
          Widget failed to load
        </p>
      </CardContent>
    </Card>
  );
}
```

### API Error Handling

```typescript
// lib/api-error.ts
export class APIError extends Error {
  constructor(
    message: string,
    public status: number,
    public code?: string
  ) {
    super(message);
    this.name = 'APIError';
  }
}

// lib/api-response.ts
export function createErrorResponse(error: unknown, status: number = 500) {
  const message = error instanceof Error ? error.message : 'Unknown error';
  
  return Response.json(
    { error: message, status },
    { status }
  );
}

export function createSuccessResponse<T>(data: T, status: number = 200) {
  return Response.json(data, { status });
}

// app/api/projects/route.ts - Example API error handling
export async function GET(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      throw new APIError('Unauthorized', 401);
    }

    const projects = await ProjectRepository.findByUserId(session.user.id);
    return createSuccessResponse(projects);
  } catch (error) {
    if (error instanceof APIError) {
      return createErrorResponse(error, error.status);
    }
    
    console.error('Unexpected error in GET /api/projects:', error);
    return createErrorResponse('Internal server error', 500);
  }
}
```

## Testing Strategy

### Testing Architecture

```typescript
// __tests__/setup.ts - Test environment setup
import { beforeAll, afterAll, afterEach } from 'vitest';
import { cleanup } from '@testing-library/react';
import { prisma } from '@/lib/db';

beforeAll(async () => {
  // Setup test database
  await prisma.$connect();
});

afterAll(async () => {
  // Cleanup test database
  await prisma.$disconnect();
});

afterEach(() => {
  cleanup();
});

// __tests__/lib/repositories/projects.test.ts - Repository tests
import { describe, it, expect, beforeEach } from 'vitest';
import { ProjectRepository } from '@/lib/repositories/projects';
import { createTestUser, createTestProject } from '../helpers';

describe('ProjectRepository', () => {
  let testUser: { id: string; email: string };

  beforeEach(async () => {
    testUser = await createTestUser();
  });

  it('should create a project successfully', async () => {
    const projectData = {
      name: 'Test Project',
      description: 'Test Description',
      userId: testUser.id,
    };

    const project = await ProjectRepository.create(projectData);

    expect(project.name).toBe(projectData.name);
    expect(project.description).toBe(projectData.description);
    expect(project.userId).toBe(testUser.id);
    expect(project.id).toBeDefined();
  });

  it('should find projects by user ID', async () => {
    await createTestProject({ userId: testUser.id, name: 'Project 1' });
    await createTestProject({ userId: testUser.id, name: 'Project 2' });

    const projects = await ProjectRepository.findByUserId(testUser.id);

    expect(projects).toHaveLength(2);
    expect(projects[0].name).toBe('Project 2'); // Most recent first
    expect(projects[1].name).toBe('Project 1');
  });
});

// __tests__/components/widget-factory.test.tsx - Component tests
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { WidgetFactory } from '@/components/widgets/widget-factory';

describe('WidgetFactory', () => {
  it('should render KPI widget correctly', () => {
    const kpiData = {
      title: 'Test KPI',
      value: 1000,
      trend: 15,
    };

    render(
      <WidgetFactory
        type="KPI"
        data={kpiData}
        id="test-kpi"
        readonly={true}
      />
    );

    expect(screen.getByText('Test KPI')).toBeInTheDocument();
    expect(screen.getByText('1000')).toBeInTheDocument();
  });

  it('should handle widget errors gracefully', () => {
    const invalidData = null as any;

    render(
      <WidgetFactory
        type="KPI"
        data={invalidData}
        id="test-error"
        readonly={true}
      />
    );

    expect(screen.getByText('Widget failed to load')).toBeInTheDocument();
  });
});

// __tests__/api/projects.test.ts - API route tests
import { describe, it, expect } from 'vitest';
import { GET, POST } from '@/app/api/projects/route';
import { createMockSession } from '../helpers';

describe('/api/projects', () => {
  it('should return projects for authenticated user', async () => {
    const mockSession = createMockSession();
    const request = new Request('http://localhost/api/projects');

    // Mock the session
    vi.mocked(getServerSession).mockResolvedValue(mockSession);

    const response = await GET(request);
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(Array.isArray(data)).toBe(true);
  });

  it('should return 401 for unauthenticated requests', async () => {
    vi.mocked(getServerSession).mockResolvedValue(null);

    const request = new Request('http://localhost/api/projects');
    const response = await GET(request);

    expect(response.status).toBe(401);
  });
});
```

### Integration Testing

```typescript
// __tests__/integration/dashboard-flow.test.ts
import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { DashboardPage } from '@/app/(dashboard)/projects/[id]/page';
import { createTestProject, createTestWidgets } from '../helpers';

describe('Dashboard Integration', () => {
  it('should complete full dashboard workflow', async () => {
    const project = await createTestProject();
    const widgets = await createTestWidgets(project.id);

    render(<DashboardPage params={{ id: project.id }} />);

    // Wait for dashboard to load
    await waitFor(() => {
      expect(screen.getByText(project.name)).toBeInTheDocument();
    });

    // Verify widgets are displayed
    widgets.forEach(widget => {
      expect(screen.getByText(widget.name)).toBeInTheDocument();
    });

    // Test AI chat interaction
    const chatInput = screen.getByPlaceholderText('Ask AI to create widgets...');
    fireEvent.change(chatInput, { target: { value: 'Create a sales chart' } });
    fireEvent.click(screen.getByText('Send'));

    // Verify AI response handling
    await waitFor(() => {
      expect(screen.getByText(/creating/i)).toBeInTheDocument();
    });
  });
});
```

## AI Integration Architecture

### Perplexity Sonar Integration

```typescript
// lib/ai/perplexity.ts
interface PerplexityRequest {
  model: 'sonar-pro';
  messages: Array<{
    role: 'system' | 'user';
    content: string;
  }>;
}

export class PerplexityService {
  private static readonly API_URL = 'https://api.perplexity.ai/chat/completions';
  private static readonly API_KEY = process.env.PERPLEXITY_API_KEY!;

  static async generateDashboard(request: AIRequest): Promise<AIResponse> {
    const systemPrompt = this.buildSystemPrompt(request.mode);
    const userPrompt = this.buildUserPrompt(request);

    const response = await fetch(this.API_URL, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${this.API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'sonar-pro',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
      }),
    });

    if (!response.ok) {
      throw new APIError(`Perplexity API error: ${response.statusText}`, response.status);
    }

    const data = await response.json();
    return this.parseResponse(data.choices[0].message.content);
  }

  private static buildSystemPrompt(mode: AIRequest['mode']): string {
    const basePrompt = `You are an AI assistant that generates interactive dashboard widgets...`;
    
    const modePrompts = {
      f1: `${basePrompt} Generate comprehensive dashboards with web data integration.`,
      l1: `${basePrompt} Generate lightweight dashboards with essential widgets only.`,
      r1: `${basePrompt} Update existing dashboards based on conversation context.`,
      r2: `${basePrompt} Modify specific widgets with surgical precision.`,
    };

    return modePrompts[mode];
  }

  private static parseResponse(content: string): AIResponse {
    try {
      const cleanContent = content.replace(/```json|```/g, '').trim();
      const parsed = JSON.parse(cleanContent);
      
      // Validate response structure
      if (!parsed.widgets || !Array.isArray(parsed.widgets)) {
        throw new Error('Invalid response structure');
      }

      return {
        message: parsed.message || 'Dashboard updated successfully',
        widgets: parsed.widgets,
        sources: parsed.sources || [],
        mode: parsed.mode || 'f1',
      };
    } catch (error) {
      throw new APIError('Failed to parse AI response', 500);
    }
  }
}
```

### Vertex AI Gemini Integration

```typescript
// lib/ai/gemini.ts
import { GoogleAuth } from 'google-auth-library';

export class GeminiService {
  private static readonly PROJECT_ID = process.env.GOOGLE_CLOUD_PROJECT_ID!;
  private static readonly LOCATION = process.env.GOOGLE_CLOUD_LOCATION || 'us-central1';

  static async generateContent(prompt: string): Promise<string> {
    const auth = new GoogleAuth({
      scopes: ['https://www.googleapis.com/auth/cloud-platform'],
    });

    const client = await auth.getClient();
    const url = `https://${this.LOCATION}-aiplatform.googleapis.com/v1/projects/${this.PROJECT_ID}/locations/${this.LOCATION}/publishers/google/models/gemini-pro:generateContent`;

    const response = await client.request({
      url,
      method: 'POST',
      data: {
        contents: [{
          parts: [{ text: prompt }],
        }],
        generationConfig: {
          temperature: 0.7,
          topP: 0.8,
          topK: 40,
          maxOutputTokens: 2048,
        },
      },
    });

    return response.data.candidates[0].content.parts[0].text;
  }
}
```

### AI API Routes

```typescript
// app/api/ai/sonar/[mode]/route.ts
import { NextRequest } from 'next/server';
import { getServerSession } from 'next-auth';
import { PerplexityService } from '@/lib/ai/perplexity';
import { createErrorResponse, createSuccessResponse } from '@/lib/api-response';

export async function POST(
  request: NextRequest,
  { params }: { params: { mode: string } }
) {
  try {
    const session = await getServerSession();
    if (!session?.user?.id) {
      return createErrorResponse('Unauthorized', 401);
    }

    const body = await request.json();
    const aiRequest: AIRequest = {
      mode: params.mode as AIRequest['mode'],
      query: body.query,
      projectId: body.projectId,
      context: body.context,
    };

    const response = await PerplexityService.generateDashboard(aiRequest);
    return createSuccessResponse(response);
  } catch (error) {
    console.error('AI API error:', error);
    return createErrorResponse(error, 500);
  }
}
```

## File Upload and Storage

### Google Cloud Storage Integration

```typescript
// lib/storage/google-cloud.ts
import { Storage } from '@google-cloud/storage';

export class CloudStorageService {
  private static storage = new Storage({
    projectId: process.env.GOOGLE_CLOUD_PROJECT_ID,
    keyFilename: process.env.GOOGLE_CLOUD_KEY_FILE,
  });

  private static bucket = this.storage.bucket(process.env.GOOGLE_CLOUD_STORAGE_BUCKET!);

  static async uploadFile(
    file: File,
    userId: string,
    projectId: string
  ): Promise<string> {
    const timestamp = Date.now();
    const filename = `${userId}/${projectId}/${timestamp}_${file.name}`;
    
    const fileBuffer = Buffer.from(await file.arrayBuffer());
    const cloudFile = this.bucket.file(filename);

    await cloudFile.save(fileBuffer, {
      metadata: {
        contentType: file.type,
        metadata: {
          originalName: file.name,
          uploadedBy: userId,
          projectId,
        },
      },
    });

    return filename;
  }

  static async deleteFile(filename: string): Promise<void> {
    await this.bucket.file(filename).delete();
  }

  static getPublicUrl(filename: string): string {
    return `https://storage.googleapis.com/${process.env.GOOGLE_CLOUD_STORAGE_BUCKET}/${filename}`;
  }
}

// app/api/upload/route.ts
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession();
    if (!session?.user?.id) {
      return createErrorResponse('Unauthorized', 401);
    }

    const formData = await request.formData();
    const file = formData.get('file') as File;
    const projectId = formData.get('projectId') as string;

    if (!file || !projectId) {
      return createErrorResponse('Missing file or project ID', 400);
    }

    const filename = await CloudStorageService.uploadFile(
      file,
      session.user.id,
      projectId
    );

    // Create data source record
    await prisma.dataSource.create({
      data: {
        name: file.name,
        path: filename,
        projectId,
        isLink: false,
        addedByAI: false,
      },
    });

    return createSuccessResponse({ filename, url: CloudStorageService.getPublicUrl(filename) });
  } catch (error) {
    return createErrorResponse(error, 500);
  }
}
```

This design document provides a comprehensive technical blueprint for rebuilding PerplexiGrid with the new technology stack while preserving all core functionality. The architecture emphasizes type safety, maintainability, and modern development practices.

## Implementation Reference

### Original PerplexiGrid Codebase
When implementing features, developers should reference the original PerplexiGrid codebase to understand existing functionality and behavior patterns:

- **Steering Documentation**: `perplexigrid/.kiro/steering/` contains comprehensive architectural guidance, API documentation, and implementation patterns
- **Source Code**: `perplexigrid/client/src/` and `perplexigrid/server/supabase/` provide working examples of all features
- **Component Structure**: Study the widget system in `perplexigrid/client/src/app/dashboard/components/widgets/` for implementation patterns
- **AI Integration**: Reference `perplexigrid/server/supabase/functions/_shared/perplexityService.ts` for AI service patterns

### Key Reference Files
- **Architecture Overview**: `perplexigrid/.kiro/steering/architecture-overview.md`
- **Widget System**: `perplexigrid/.kiro/steering/widget-system-documentation.md`
- **AI Integration**: `perplexigrid/.kiro/steering/ai-integration.md`
- **Database Schema**: `perplexigrid/.kiro/steering/database-schema-documentation.md`
- **API Documentation**: `perplexigrid/.kiro/steering/internal-api-documentation.md`
- **Grid Layout**: `perplexigrid/.kiro/steering/interactive-features-grid-layout.md`

### Implementation Strategy
1. **Study First**: Review relevant steering docs and source code before implementing each feature
2. **Preserve Behavior**: Ensure the new implementation matches the original functionality exactly
3. **Adapt Patterns**: Translate Material-UI patterns to shadcn/ui equivalents
4. **Maintain APIs**: Keep the same data structures and API contracts where possible
