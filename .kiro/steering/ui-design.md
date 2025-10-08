# UI and Design Guidelines

## Overview

This document establishes UI and design guidelines for the PerplexiGrid migration based on shadcn/ui and AI Elements principles. Both libraries follow a "copy-and-paste" philosophy where components are copied into your codebase rather than installed as npm packages, giving you full ownership and customization control.

## Design Philosophy

### shadcn/ui Core Principles

shadcn/ui is **not a component library** - it's a collection of copy-and-paste components that you own:

1. **Copy, don't install**: Components are copied into your project, not installed as dependencies
2. **Full ownership**: You own the code and can modify it as needed
3. **Built on standards**: Uses Radix UI primitives and Tailwind CSS
4. **Composition over configuration**: Build complex components by composing simpler ones
5. **Accessible by default**: All components follow accessibility best practices

### AI Elements Philosophy

AI Elements follows the same copy-and-paste approach as shadcn/ui:

1. **Purpose-built for AI**: Components specifically designed for AI chat interfaces
2. **shadcn/ui compatible**: Built on the same foundation as shadcn/ui
3. **Vercel AI SDK integration**: Seamlessly works with `useChat` and other AI SDK hooks
4. **Copy-and-own**: Same philosophy - you copy the components and own them

### Component Composition Strategy

- **Use compound components**: Group related functionality (e.g., `Card` with `CardHeader`, `CardContent`)
- **Leverage composition patterns**: Build complex UIs by combining base components
- **Maintain component boundaries**: Each component has a single responsibility
- **Follow React patterns**: Use children props, render props, and context appropriately

## shadcn/ui Integration

### Installation and Setup

```bash
# Initialize shadcn/ui with CSS variables for theming
npx shadcn@latest init

# Configure components.json for CSS variables
{
  "style": "default",
  "rsc": true,
  "tailwind": {
    "config": "tailwind.config.js",
    "css": "app/globals.css",
    "baseColor": "neutral",
    "cssVariables": true
  },
  "aliases": {
    "components": "@/components",
    "utils": "@/lib/utils",
    "ui": "@/components/ui",
    "lib": "@/lib",
    "hooks": "@/hooks"
  },
  "iconLibrary": "lucide"
}
```

### Theming System

#### CSS Variables Configuration

Use the modern CSS variables approach for centralized theming:

```css
/* app/globals.css */
@import "tailwindcss";
@import "tw-animate-css";

@custom-variant dark (&:is(.dark *));

:root {
  --background: oklch(1 0 0);
  --foreground: oklch(0.145 0 0);
  --card: oklch(1 0 0);
  --card-foreground: oklch(0.145 0 0);
  --popover: oklch(1 0 0);
  --popover-foreground: oklch(0.145 0 0);
  --primary: oklch(0.205 0 0);
  --primary-foreground: oklch(0.985 0 0);
  --secondary: oklch(0.97 0 0);
  --secondary-foreground: oklch(0.205 0 0);
  --muted: oklch(0.97 0 0);
  --muted-foreground: oklch(0.556 0 0);
  --accent: oklch(0.97 0 0);
  --accent-foreground: oklch(0.205 0 0);
  --destructive: oklch(0.577 0.245 27.325);
  --destructive-foreground: oklch(0.577 0.245 27.325);
  --border: oklch(0.922 0 0);
  --input: oklch(0.922 0 0);
  --ring: oklch(0.708 0 0);
  --chart-1: oklch(0.646 0.222 41.116);
  --chart-2: oklch(0.6 0.118 184.704);
  --chart-3: oklch(0.398 0.07 227.392);
  --chart-4: oklch(0.828 0.189 84.429);
  --chart-5: oklch(0.769 0.188 70.08);
  --radius: 0.625rem;
  --sidebar: oklch(0.985 0 0);
  --sidebar-foreground: oklch(0.145 0 0);
  --sidebar-primary: oklch(0.205 0 0);
  --sidebar-primary-foreground: oklch(0.985 0 0);
  --sidebar-accent: oklch(0.97 0 0);
  --sidebar-accent-foreground: oklch(0.205 0 0);
  --sidebar-border: oklch(0.922 0 0);
  --sidebar-ring: oklch(0.708 0 0);
}

.dark {
  --background: oklch(0.145 0 0);
  --foreground: oklch(0.985 0 0);
  --card: oklch(0.145 0 0);
  --card-foreground: oklch(0.985 0 0);
  --popover: oklch(0.145 0 0);
  --popover-foreground: oklch(0.985 0 0);
  --primary: oklch(0.985 0 0);
  --primary-foreground: oklch(0.205 0 0);
  --secondary: oklch(0.269 0 0);
  --secondary-foreground: oklch(0.985 0 0);
  --muted: oklch(0.269 0 0);
  --muted-foreground: oklch(0.708 0 0);
  --accent: oklch(0.269 0 0);
  --accent-foreground: oklch(0.985 0 0);
  --destructive: oklch(0.396 0.141 25.723);
  --destructive-foreground: oklch(0.637 0.237 25.331);
  --border: oklch(0.269 0 0);
  --input: oklch(0.269 0 0);
  --ring: oklch(0.439 0 0);
  --chart-1: oklch(0.488 0.243 264.376);
  --chart-2: oklch(0.696 0.17 162.48);
  --chart-3: oklch(0.769 0.188 70.08);
  --chart-4: oklch(0.627 0.265 303.9);
  --chart-5: oklch(0.645 0.246 16.439);
  --sidebar: oklch(0.205 0 0);
  --sidebar-foreground: oklch(0.985 0 0);
  --sidebar-primary: oklch(0.488 0.243 264.376);
  --sidebar-primary-foreground: oklch(0.985 0 0);
  --sidebar-accent: oklch(0.269 0 0);
  --sidebar-accent-foreground: oklch(0.985 0 0);
  --sidebar-border: oklch(0.269 0 0);
  --sidebar-ring: oklch(0.439 0 0);
}

@layer base {
  * {
    @apply border-border outline-ring/50;
  }
  body {
    @apply bg-background text-foreground;
  }
}
```

#### Theme Provider Implementation

```tsx
// components/theme-provider.tsx
"use client";

import * as React from "react";
import { ThemeProvider as NextThemesProvider } from "next-themes";

export function ThemeProvider({
  children,
  ...props
}: React.ComponentProps<typeof NextThemesProvider>) {
  return <NextThemesProvider {...props}>{children}</NextThemesProvider>;
}
```

#### Theme Toggle Component

```tsx
// components/theme-toggle.tsx
"use client";

import * as React from "react";
import { Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export function ThemeToggle() {
  const { setTheme } = useTheme();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon">
          <Sun className="h-[1.2rem] w-[1.2rem] rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" />
          <Moon className="absolute h-[1.2rem] w-[1.2rem] rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" />
          <span className="sr-only">Toggle theme</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onClick={() => setTheme("light")}>
          Light
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => setTheme("dark")}>
          Dark
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => setTheme("system")}>
          System
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
```

### Component Usage Guidelines

#### Base Components

Use shadcn/ui components as your foundation:

```tsx
// ✅ Good: Use shadcn/ui components directly
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

// ✅ Good: Apply consistent theming with CSS variables
<Button className="bg-primary text-primary-foreground">
  Primary Action
</Button>

// ❌ Avoid: Custom styling that breaks theme consistency
<button className="bg-blue-500 text-white">
  Custom Button
</button>
```

#### Composition Patterns

Build complex components by composing base components:

```tsx
// components/search-input.tsx
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

interface SearchInputProps {
  placeholder?: string;
  onSearch: (query: string) => void;
}

export function SearchInput({ placeholder, onSearch }: SearchInputProps) {
  const [query, setQuery] = React.useState("");

  return (
    <div className="flex w-full max-w-sm items-center space-x-2">
      <Input
        type="text"
        placeholder={placeholder}
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
      <Button type="submit" size="icon" onClick={() => onSearch(query)}>
        <Search className="h-4 w-4" />
      </Button>
    </div>
  );
}
```

#### Compound Components Pattern

Use shadcn/ui's compound component approach:

```tsx
// components/widget-card.tsx
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { MoreHorizontal } from "lucide-react";

interface WidgetCardProps {
  children: React.ReactNode;
}

interface WidgetCardHeaderProps {
  title: string;
  onEdit?: () => void;
  onDelete?: () => void;
  onReference?: () => void;
}

interface WidgetCardContentProps {
  children: React.ReactNode;
}

function WidgetCard({ children }: WidgetCardProps) {
  return <Card className="w-full h-full">{children}</Card>;
}

function WidgetCardHeader({
  title,
  onEdit,
  onDelete,
  onReference,
}: WidgetCardHeaderProps) {
  return (
    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
      <CardTitle className="text-sm font-medium">{title}</CardTitle>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon">
            <MoreHorizontal className="h-4 w-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          {onEdit && <DropdownMenuItem onClick={onEdit}>Edit</DropdownMenuItem>}
          {onReference && (
            <DropdownMenuItem onClick={onReference}>Reference</DropdownMenuItem>
          )}
          {onDelete && (
            <DropdownMenuItem onClick={onDelete} className="text-destructive">
              Delete
            </DropdownMenuItem>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
    </CardHeader>
  );
}

function WidgetCardContent({ children }: WidgetCardContentProps) {
  return <CardContent>{children}</CardContent>;
}

// Export compound component
WidgetCard.Header = WidgetCardHeader;
WidgetCard.Content = WidgetCardContent;

export { WidgetCard };

// Usage:
// <WidgetCard>
//   <WidgetCard.Header title="Sales Chart" onEdit={handleEdit} onDelete={handleDelete} />
//   <WidgetCard.Content>
//     <ChartComponent />
//   </WidgetCard.Content>
// </WidgetCard>
```

## AI Elements Integration

### Installation and Setup

```bash
# Install AI Elements
npx ai-elements@latest

# Or install specific components
npx ai-elements@latest add conversation
npx ai-elements@latest add message
npx ai-elements@latest add response
```

### AI Elements Integration

Use AI Elements components for AI-specific functionality:

```tsx
// ✅ Good: Use AI Elements directly with Vercel AI SDK
import { useChat } from "@ai-sdk/react";
import {
  Conversation,
  ConversationContent,
  ConversationScrollButton,
} from "@/components/ai-elements/conversation";
import {
  Message,
  MessageContent,
  MessageAvatar,
} from "@/components/ai-elements/message";
import { Response } from "@/components/ai-elements/response";

export function ChatInterface() {
  const { messages } = useChat();

  return (
    <Conversation className="h-full">
      <ConversationContent>
        {messages.map((message, index) => (
          <Message key={index} from={message.role}>
            <MessageContent>
              <Response>{message.content}</Response>
            </MessageContent>
            <MessageAvatar
              name={message.role === "user" ? "You" : "AI"}
              src={getAvatarUrl(message.role)}
            />
          </Message>
        ))}
      </ConversationContent>
      <ConversationScrollButton />
    </Conversation>
  );
}
```

### Custom AI Components

Build custom AI components using shadcn/ui base components:

```tsx
// components/ai-tool-display.tsx
import { Badge } from "@/components/ui/badge";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { cn } from "@/lib/utils";
import {
  CheckCircleIcon,
  WrenchIcon,
  ChevronDownIcon,
  CircleIcon,
  ClockIcon,
  XCircleIcon,
} from "lucide-react";

interface ToolDisplayProps {
  type: string;
  state:
    | "input-streaming"
    | "input-available"
    | "output-available"
    | "output-error";
  input?: any;
  output?: React.ReactNode;
  errorText?: string;
}

export function ToolDisplay({
  type,
  state,
  input,
  output,
  errorText,
}: ToolDisplayProps) {
  const getStatusBadge = (status: typeof state) => {
    const config = {
      "input-streaming": { label: "Pending", icon: CircleIcon },
      "input-available": { label: "Running", icon: ClockIcon },
      "output-available": { label: "Completed", icon: CheckCircleIcon },
      "output-error": { label: "Error", icon: XCircleIcon },
    };

    const { label, icon: Icon } = config[status];

    return (
      <Badge variant="secondary" className="rounded-full text-xs">
        <Icon className="size-4 mr-1" />
        {label}
      </Badge>
    );
  };

  return (
    <Collapsible className="not-prose mb-4 w-full rounded-md border">
      <CollapsibleTrigger className="flex w-full items-center justify-between gap-4 p-3">
        <div className="flex items-center gap-2">
          <WrenchIcon className="size-4 text-muted-foreground" />
          <span className="font-medium text-sm">{type}</span>
          {getStatusBadge(state)}
        </div>
        <ChevronDownIcon className="size-4 text-muted-foreground transition-transform group-data-[state=open]:rotate-180" />
      </CollapsibleTrigger>

      <CollapsibleContent className="data-[state=closed]:fade-out-0 data-[state=open]:slide-in-from-top-2">
        {input && (
          <div className="space-y-2 overflow-hidden p-4">
            <h4 className="font-medium text-muted-foreground text-xs uppercase tracking-wide">
              Parameters
            </h4>
            <div className="rounded-md bg-muted/50 p-3">
              <pre className="text-xs">{JSON.stringify(input, null, 2)}</pre>
            </div>
          </div>
        )}

        {(output || errorText) && (
          <div className="space-y-2 p-4">
            <h4 className="font-medium text-muted-foreground text-xs uppercase tracking-wide">
              {errorText ? "Error" : "Result"}
            </h4>
            <div
              className={cn(
                "overflow-x-auto rounded-md text-xs p-3",
                errorText
                  ? "bg-destructive/10 text-destructive"
                  : "bg-muted/50 text-foreground"
              )}
            >
              {errorText ? <div>{errorText}</div> : <div>{output}</div>}
            </div>
          </div>
        )}
      </CollapsibleContent>
    </Collapsible>
  );
}
```

## Component Architecture Guidelines

### File Organization

Follow shadcn/ui's recommended structure:

```
components/
├── ui/                     # shadcn/ui components (copied via CLI)
│   ├── button.tsx
│   ├── card.tsx
│   ├── input.tsx
│   ├── dropdown-menu.tsx
│   └── ...
├── ai-elements/           # AI Elements components (copied via CLI)
│   ├── conversation.tsx
│   ├── message.tsx
│   ├── response.tsx
│   └── ...
├── widgets/               # Widget-specific components
│   ├── widget-card.tsx
│   ├── widget-grid.tsx
│   ├── chart-widget.tsx
│   └── ...
├── layout/                # Layout components
│   ├── header.tsx
│   ├── sidebar.tsx
│   ├── dashboard-layout.tsx
│   └── ...
├── forms/                 # Form components
│   ├── project-form.tsx
│   ├── search-input.tsx
│   └── ...
└── features/              # Feature-specific components
    ├── auth/
    ├── dashboard/
    ├── projects/
    └── ...
```

### Component Naming Conventions

- **Base Components**: PascalCase matching shadcn/ui (Button, Card, Input)
- **Composed Components**: Descriptive PascalCase (SearchInput, WidgetCard, ProjectForm)
- **Layout Components**: Layout-focused (DashboardLayout, AuthLayout)
- **Feature Components**: Feature-specific (ProjectList, ChatPanel)

### Props Interface Patterns

```tsx
// ✅ Good: Extend HTML element props
interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'default' | 'destructive' | 'outline' | 'secondary' | 'ghost' | 'link'
  size?: 'default' | 'sm' | 'lg' | 'icon'
}

// ✅ Good: Use discriminated unions for variants
interface WidgetProps {
  id: string
  title: string
} & (
  | { type: 'chart'; data: ChartData }
  | { type: 'kpi'; data: KPIData }
  | { type: 'table'; data: TableData }
)

// ✅ Good: Optional callback props with clear naming
interface WidgetCardProps {
  widget: Widget
  onEdit?: (widget: Widget) => void
  onDelete?: (widgetId: string) => void
  onReference?: (widgetId: string) => void
  readonly?: boolean
}
```

### Styling Guidelines

#### Use CSS Variables for Theming

```tsx
// ✅ Good: Use semantic color classes
<div className="bg-background text-foreground border-border">
  <h1 className="text-primary">Title</h1>
  <p className="text-muted-foreground">Description</p>
</div>

// ❌ Avoid: Hard-coded colors
<div className="bg-white text-black border-gray-200">
  <h1 className="text-blue-600">Title</h1>
  <p className="text-gray-500">Description</p>
</div>
```

#### Responsive Design Patterns

```tsx
// ✅ Good: Mobile-first responsive design
<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
  {widgets.map(widget => (
    <WidgetCard key={widget.id} widget={widget} />
  ))}
</div>

// ✅ Good: Responsive text sizing
<h1 className="text-2xl md:text-3xl lg:text-4xl font-bold">
  Dashboard
</h1>
```

#### Consistent Spacing

```tsx
// ✅ Good: Use consistent spacing scale
<div className="space-y-4">
  <div className="p-4 border rounded-lg">
    <h2 className="mb-2 text-lg font-semibold">Section Title</h2>
    <p className="text-muted-foreground">Section content</p>
  </div>
</div>
```

## Accessibility Guidelines

### Semantic HTML

```tsx
// ✅ Good: Use semantic HTML elements
<main>
  <header>
    <nav aria-label="Main navigation">
      <ul>
        <li>
          <a href="/dashboard">Dashboard</a>
        </li>
        <li>
          <a href="/projects">Projects</a>
        </li>
      </ul>
    </nav>
  </header>

  <section aria-labelledby="widgets-heading">
    <h2 id="widgets-heading">Widgets</h2>
    <div role="grid" aria-label="Widget grid">
      {/* Widget content */}
    </div>
  </section>
</main>
```

### ARIA Labels and Roles

```tsx
// ✅ Good: Proper ARIA attributes
<Button
  variant="ghost"
  size="icon"
  aria-label="Toggle theme"
  aria-expanded={isOpen}
>
  <Sun className="h-4 w-4" />
  <span className="sr-only">Toggle theme</span>
</Button>

// ✅ Good: Accessible form controls
<div className="space-y-2">
  <Label htmlFor="project-name">Project Name</Label>
  <Input
    id="project-name"
    aria-describedby="project-name-description"
    required
  />
  <p id="project-name-description" className="text-sm text-muted-foreground">
    Enter a descriptive name for your project
  </p>
</div>
```

### Keyboard Navigation

```tsx
// ✅ Good: Keyboard accessible components
<DropdownMenu>
  <DropdownMenuTrigger asChild>
    <Button variant="outline">
      Options
      <ChevronDown className="ml-2 h-4 w-4" />
    </Button>
  </DropdownMenuTrigger>
  <DropdownMenuContent>
    <DropdownMenuItem onSelect={handleEdit}>
      <Edit className="mr-2 h-4 w-4" />
      Edit
    </DropdownMenuItem>
    <DropdownMenuItem onSelect={handleDelete}>
      <Trash className="mr-2 h-4 w-4" />
      Delete
    </DropdownMenuItem>
  </DropdownMenuContent>
</DropdownMenu>
```

## Performance Guidelines

### Component Optimization

```tsx
// ✅ Good: Memoize expensive components
const WidgetChart = React.memo(({ data }: { data: ChartData }) => {
  const chartOptions = React.useMemo(() => generateChartOptions(data), [data]);

  return <EChartsReact option={chartOptions} />;
});

// ✅ Good: Use callback memoization
const WidgetGrid = ({ widgets }: { widgets: Widget[] }) => {
  const handleWidgetEdit = React.useCallback((widget: Widget) => {
    // Edit logic
  }, []);

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      {widgets.map((widget) => (
        <WidgetCard key={widget.id} widget={widget} onEdit={handleWidgetEdit} />
      ))}
    </div>
  );
};
```

### Lazy Loading

```tsx
// ✅ Good: Lazy load heavy components
const ChartWidget = React.lazy(() => import("./chart-widget"));
const TableWidget = React.lazy(() => import("./table-widget"));

function WidgetRenderer({ widget }: { widget: Widget }) {
  return (
    <Suspense fallback={<WidgetSkeleton />}>
      {widget.type === "chart" && <ChartWidget data={widget.data} />}
      {widget.type === "table" && <TableWidget data={widget.data} />}
    </Suspense>
  );
}
```

## Testing Guidelines

### Component Testing

```tsx
// ✅ Good: Test component behavior, not implementation
import { render, screen, fireEvent } from "@testing-library/react";
import { ThemeProvider } from "@/components/theme-provider";
import { WidgetCard } from "@/components/organisms/widget-card";

function renderWithTheme(component: React.ReactElement) {
  return render(
    <ThemeProvider attribute="class" defaultTheme="light">
      {component}
    </ThemeProvider>
  );
}

describe("WidgetCard", () => {
  it("should display widget title", () => {
    const widget = { id: "1", title: "Test Widget", type: "kpi", data: {} };

    renderWithTheme(<WidgetCard widget={widget} />);

    expect(screen.getByText("Test Widget")).toBeInTheDocument();
  });

  it("should call onEdit when edit button is clicked", () => {
    const widget = { id: "1", title: "Test Widget", type: "kpi", data: {} };
    const onEdit = jest.fn();

    renderWithTheme(<WidgetCard widget={widget} onEdit={onEdit} />);

    fireEvent.click(screen.getByRole("button", { name: /options/i }));
    fireEvent.click(screen.getByText("Edit"));

    expect(onEdit).toHaveBeenCalledWith(widget);
  });
});
```

## Installation and Setup

### shadcn/ui Setup

```bash
# Initialize shadcn/ui in your project
npx shadcn@latest init

# Add individual components as needed
npx shadcn@latest add button
npx shadcn@latest add card
npx shadcn@latest add input
npx shadcn@latest add dropdown-menu

# Components are copied to components/ui/
```

### AI Elements Setup

```bash
# Install all AI Elements components
npx ai-elements@latest

# Or add individual components
npx ai-elements@latest add conversation
npx ai-elements@latest add message
npx ai-elements@latest add response

# Alternative: Use shadcn CLI with registry URL
npx shadcn@latest add https://registry.ai-sdk.dev/conversation.json
```

## Migration Guidelines

### From Material-UI to shadcn/ui

```tsx
// Before (Material-UI)
import {
  Card,
  CardContent,
  CardHeader,
  Typography,
  IconButton,
} from "@mui/material";
import { MoreVert } from "@mui/icons-material";

function OldWidgetCard({ title, children }) {
  return (
    <Card>
      <CardHeader
        title={<Typography variant="h6">{title}</Typography>}
        action={
          <IconButton>
            <MoreVert />
          </IconButton>
        }
      />
      <CardContent>{children}</CardContent>
    </Card>
  );
}

// After (shadcn/ui) - Copy components first with CLI
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { MoreHorizontal } from "lucide-react";

function NewWidgetCard({ title, children }) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium">{title}</CardTitle>
        <Button variant="ghost" size="icon">
          <MoreHorizontal className="h-4 w-4" />
        </Button>
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  );
}
```

## Best Practices Summary

### Core Principles

1. **Copy, Don't Install**: Use CLI to copy components into your project rather than installing packages
2. **Own Your Components**: Modify copied components as needed for your specific requirements
3. **Use CSS Variables**: Enable `cssVariables: true` in components.json for centralized theming
4. **Composition Over Configuration**: Build complex UIs by composing base components
5. **Follow shadcn/ui Patterns**: Use compound components and established patterns

### Development Workflow

1. **Research with Context-7 MCP**: Always check official documentation before implementation
2. **Copy Components First**: Use CLI to add components before building features
3. **Customize as Needed**: Modify copied components to fit your requirements
4. **Maintain Consistency**: Follow established patterns across your codebase
5. **Test Component Behavior**: Focus on testing functionality, not implementation details

### Component Guidelines

1. **Use Base Components**: Start with shadcn/ui and AI Elements components
2. **Compose Complex UIs**: Build features by combining base components
3. **Maintain Accessibility**: All components should follow accessibility best practices
4. **Responsive Design**: Use mobile-first responsive patterns
5. **Type Safety**: Use TypeScript interfaces and proper typing

### AI-Specific Guidelines

1. **Use AI Elements**: Leverage AI Elements for chat interfaces and AI-specific UI
2. **Integrate with AI SDK**: Use `useChat` and other Vercel AI SDK hooks
3. **Follow AI Patterns**: Use established patterns for streaming, tool calls, etc.
4. **Customize AI Components**: Modify AI Elements components as needed for your use case

This approach ensures you have full control over your UI components while leveraging the best practices and accessibility features of shadcn/ui and AI Elements.
