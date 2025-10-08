---
inclusion: always
---

# Development Environment Setup Guide

## Overview

PerplexiGrid is a full-stack application built with React frontend and Supabase backend. This guide provides comprehensive setup instructions for local development, including all dependencies, environment variables, and configuration requirements.

## Prerequisites

### System Requirements
- **Node.js**: Version 18.0.0 or higher
- **npm**: Version 8.0.0 or higher (comes with Node.js)
- **Git**: Latest version for version control
- **Modern Browser**: Chrome, Firefox, Safari, or Edge for testing

### External Services
- **Supabase Account**: For backend services and database
- **Perplexity API Key**: For AI-powered dashboard generation

## Project Structure

```
perplexigrid/
├── client/                 # React frontend application
│   ├── src/               # Source code
│   ├── public/            # Static assets
│   ├── package.json       # Frontend dependencies
│   └── vite.config.ts     # Vite configuration
├── server/                # Supabase backend
│   └── supabase/
│       ├── functions/     # Edge functions
│       ├── config.toml    # Supabase configuration
│       └── migrations/    # Database migrations
└── .kiro/                 # Kiro IDE configuration
    ├── specs/             # Feature specifications
    └── steering/          # Development guidelines
```

## Installation Steps

### 1. Clone the Repository

```bash
git clone https://github.com/PetarRan/perplexigrid.git
cd perplexigrid
```

### 2. Install Node.js Dependencies

#### Frontend Dependencies
```bash
cd client
npm install
```

**Key Frontend Dependencies:**
- **React 19.0.0**: Core UI framework
- **Material-UI 7.1.0**: Component library and design system
- **ECharts 5.6.0**: Data visualization library
- **React Grid Layout 1.5.1**: Drag-and-drop grid system
- **Supabase JS 2.49.4**: Backend client library
- **Vite 6.3.1**: Build tool and development server

#### Verify Installation
```bash
npm list --depth=0
```

### 3. Install Supabase CLI

#### Using npm (Recommended)
```bash
npm install -g @supabase/cli
```

#### Using Homebrew (macOS)
```bash
brew install supabase/tap/supabase
```

#### Verify Installation
```bash
supabase --version
```

## Environment Configuration

### Frontend Environment Variables

Create a `.env.local` file in the `client/` directory:

```bash
cd client
touch .env.local
```

Add the following environment variables:

```env
# Supabase Configuration
VITE_SUPABASE_URL=your_supabase_project_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key

# Optional: Development Settings
VITE_APP_ENV=development
VITE_DEBUG_MODE=true
```

**Environment Variable Descriptions:**
- `VITE_SUPABASE_URL`: Your Supabase project URL (found in Supabase dashboard)
- `VITE_SUPABASE_ANON_KEY`: Public anonymous key for Supabase client
- `VITE_APP_ENV`: Application environment (development/production)
- `VITE_DEBUG_MODE`: Enable debug logging in development

### Backend Environment Variables

Supabase Edge Functions use environment variables configured in the Supabase dashboard or local development environment.

**Required Variables:**
- `PPLX_API_KEY`: Perplexity API key for AI integration
- `SUPABASE_URL`: Supabase project URL
- `SUPABASE_SERVICE_ROLE_KEY`: Service role key for server-side operations

## Supabase Local Development Setup

### 1. Initialize Supabase

```bash
cd server
supabase init
```

### 2. Start Local Supabase Services

```bash
supabase start
```

This command starts:
- **PostgreSQL Database**: Port 54322
- **API Gateway**: Port 54321
- **Supabase Studio**: Port 54323 (Database management UI)
- **Inbucket**: Port 54324 (Email testing)
- **Edge Runtime**: Port 8083 (Functions debugging)

### 3. Configure Local Environment

The `server/supabase/config.toml` file contains all local development settings:

```toml
# Key configuration sections
[api]
enabled = true
port = 54321

[db]
port = 54322
major_version = 17

[studio]
enabled = true
port = 54323

[auth]
site_url = "http://127.0.0.1:3000"
jwt_expiry = 3600
enable_signup = true

[edge_runtime]
enabled = true
policy = "oneshot"
deno_version = 1
```

### 4. Set Edge Function Environment Variables

```bash
# Set Perplexity API key for local development
supabase secrets set PPLX_API_KEY=your_perplexity_api_key
```

### 5. Deploy Edge Functions Locally

```bash
supabase functions deploy call-perplexity
```

## Development Workflow

### 1. Start Development Servers

#### Terminal 1: Start Supabase Services
```bash
cd server
supabase start
```

#### Terminal 2: Start Frontend Development Server
```bash
cd client
npm run dev
```

The application will be available at:
- **Frontend**: http://localhost:5173
- **Supabase API**: http://localhost:54321
- **Supabase Studio**: http://localhost:54323

### 2. Development Commands

#### Frontend Commands
```bash
# Start development server
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview

# Run linting
npm run lint

# Type checking
npx tsc --noEmit
```

#### Backend Commands
```bash
# Start Supabase services
supabase start

# Stop Supabase services
supabase stop

# Reset database
supabase db reset

# Generate TypeScript types
supabase gen types typescript --local > types/database.ts

# Deploy functions
supabase functions deploy

# View function logs
supabase functions logs call-perplexity
```

## Docker Development Setup (Alternative)

### 1. Create Docker Configuration

Create `docker-compose.yml` in the project root:

```yaml
version: '3.8'

services:
  frontend:
    build:
      context: ./client
      dockerfile: Dockerfile.dev
    ports:
      - "5173:5173"
    volumes:
      - ./client:/app
      - /app/node_modules
    environment:
      - VITE_SUPABASE_URL=${VITE_SUPABASE_URL}
      - VITE_SUPABASE_ANON_KEY=${VITE_SUPABASE_ANON_KEY}
    depends_on:
      - supabase

  supabase:
    image: supabase/supabase:latest
    ports:
      - "54321:54321"
      - "54323:54323"
    environment:
      - POSTGRES_PASSWORD=${POSTGRES_PASSWORD}
      - PPLX_API_KEY=${PPLX_API_KEY}
    volumes:
      - ./server/supabase:/supabase
      - supabase_data:/var/lib/postgresql/data

volumes:
  supabase_data:
```

### 2. Create Frontend Dockerfile

Create `client/Dockerfile.dev`:

```dockerfile
FROM node:18-alpine

WORKDIR /app

# Copy package files
COPY package*.json ./

# Install dependencies
RUN npm install

# Copy source code
COPY . .

# Expose port
EXPOSE 5173

# Start development server
CMD ["npm", "run", "dev", "--", "--host", "0.0.0.0"]
```

### 3. Start with Docker Compose

```bash
# Create environment file
cp .env.example .env

# Start all services
docker-compose up -d

# View logs
docker-compose logs -f

# Stop services
docker-compose down
```

## Troubleshooting

### Common Issues and Solutions

#### 1. Node.js Version Issues
```bash
# Check Node.js version
node --version

# Use Node Version Manager (nvm) to switch versions
nvm install 18
nvm use 18
```

#### 2. Port Conflicts
```bash
# Check what's running on ports
lsof -i :5173  # Frontend port
lsof -i :54321 # Supabase API port

# Kill processes if needed
kill -9 <PID>
```

#### 3. Supabase Connection Issues
```bash
# Check Supabase status
supabase status

# Restart Supabase services
supabase stop
supabase start
```

#### 4. Environment Variable Issues
```bash
# Verify environment variables are loaded
echo $VITE_SUPABASE_URL

# Check .env.local file exists and has correct format
cat client/.env.local
```

#### 5. Dependency Issues
```bash
# Clear npm cache
npm cache clean --force

# Delete node_modules and reinstall
rm -rf node_modules package-lock.json
npm install
```

### Performance Optimization

#### 1. Development Server Optimization
```bash
# Increase Node.js memory limit
export NODE_OPTIONS="--max-old-space-size=4096"

# Use faster package manager (optional)
npm install -g pnpm
pnpm install  # Instead of npm install
```

#### 2. Vite Configuration Optimization

Update `client/vite.config.ts`:

```typescript
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from 'path';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    }
  },
  server: {
    port: 5173,
    host: true,
    hmr: {
      overlay: false  // Disable error overlay for better performance
    }
  },
  build: {
    sourcemap: true,
    rollupOptions: {
      output: {
        manualChunks: {
          vendor: ['react', 'react-dom'],
          mui: ['@mui/material', '@mui/icons-material'],
          charts: ['echarts', 'echarts-for-react']
        }
      }
    }
  }
});
```

## Development Best Practices

### 1. Code Organization
- Follow the established folder structure
- Use TypeScript for type safety
- Implement proper error handling
- Write meaningful commit messages

### 2. Environment Management
- Never commit `.env` files to version control
- Use different environment files for different stages
- Validate environment variables on startup

### 3. Database Management
- Run migrations in order
- Use Supabase Studio for database inspection
- Backup data before major changes

### 4. Testing Setup
```bash
# Install testing dependencies
npm install --save-dev @testing-library/react @testing-library/jest-dom vitest

# Run tests
npm run test
```

## Next Steps

After completing the development environment setup:

1. **Database Setup**: Follow the database documentation guide
2. **API Integration**: Review the API documentation
3. **Widget Development**: Explore the widget system documentation
4. **Deployment**: Check deployment guidelines for production setup

## Reference Files

- **Frontend Package**: #[[file:client/package.json]]
- **Vite Configuration**: #[[file:client/vite.config.ts]]
- **Supabase Configuration**: #[[file:server/supabase/config.toml]]
- **Edge Functions**: #[[file:server/supabase/functions/call-perplexity/index.ts]]
- **AI Service**: #[[file:server/supabase/functions/_shared/perplexityService.ts]]
- **Frontend Architecture**: #[[file:.kiro/steering/frontend-architecture.md]]
- **Backend Architecture**: #[[file:.kiro/steering/backend-architecture.md]]