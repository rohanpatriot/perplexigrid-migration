# Deployment Guide

This guide covers different deployment options for PerplexiGrid.

## Prerequisites

- Node.js 20+
- pnpm package manager
- Google Cloud account with billing enabled
- PostgreSQL database (Google Cloud SQL recommended)

## Environment Setup

1. Copy environment template:

   ```bash
   cp .env.example .env.local
   ```

2. Configure all required environment variables (see [ENVIRONMENT_SETUP.md](./ENVIRONMENT_SETUP.md))

## Deployment Options

### 1. Vercel (Recommended)

Vercel provides the best integration with Next.js applications.

#### Setup Steps:

1. **Install Vercel CLI:**

   ```bash
   npm i -g vercel
   ```

2. **Login to Vercel:**

   ```bash
   vercel login
   ```

3. **Deploy:**

   ```bash
   vercel --prod
   ```

4. **Configure Environment Variables:**
   - Go to your Vercel dashboard
   - Navigate to your project settings
   - Add all environment variables from `.env.example`

#### Vercel Configuration:

The application includes an optimized `next.config.ts` with production-ready settings:

- **Standalone output** for Docker deployment compatibility
- **Image optimization** with WebP/AVIF formats and 31-day caching
- **Security headers** (X-Frame-Options, X-Content-Type-Options, Referrer-Policy)
- **Bundle optimization** with tree shaking and vendor chunking
- **Caching strategy** with differentiated TTL for assets and API responses

Optional `vercel.json` for custom configuration:

```json
{
  "buildCommand": "pnpm build",
  "devCommand": "pnpm dev",
  "installCommand": "pnpm install",
  "framework": "nextjs",
  "functions": {
    "app/api/**/*.ts": {
      "maxDuration": 30
    }
  }
}
```

### 2. Railway

Railway offers simple deployment with built-in PostgreSQL.

#### Setup Steps:

1. **Install Railway CLI:**

   ```bash
   npm install -g @railway/cli
   ```

2. **Login and Initialize:**

   ```bash
   railway login
   railway init
   ```

3. **Add PostgreSQL:**

   ```bash
   railway add postgresql
   ```

4. **Deploy:**
   ```bash
   railway up
   ```

### 3. Docker Deployment

Use Docker for containerized deployment on any platform.

#### Build and Run:

```bash
# Build the Docker image
docker build -t perplexigrid .

# Run the container
docker run -p 3000:3000 \
  -e DATABASE_URL="your-database-url" \
  -e NEXTAUTH_SECRET="your-secret" \
  -e NEXTAUTH_URL="https://your-domain.com" \
  -e GOOGLE_CLIENT_ID="your-client-id" \
  -e GOOGLE_CLIENT_SECRET="your-client-secret" \
  perplexigrid
```

#### Docker Compose (Development):

```bash
# Start PostgreSQL and Redis
docker-compose up postgres redis -d

# Build and run the application
docker-compose --profile production up
```

### 4. Google Cloud Run

Deploy to Google Cloud Run for serverless scaling.

#### Setup Steps:

1. **Build and push to Google Container Registry:**

   ```bash
   # Configure Docker for GCR
   gcloud auth configure-docker

   # Build and tag
   docker build -t gcr.io/YOUR_PROJECT_ID/perplexigrid .

   # Push to registry
   docker push gcr.io/YOUR_PROJECT_ID/perplexigrid
   ```

2. **Deploy to Cloud Run:**
   ```bash
   gcloud run deploy perplexigrid \
     --image gcr.io/YOUR_PROJECT_ID/perplexigrid \
     --platform managed \
     --region us-central1 \
     --allow-unauthenticated \
     --set-env-vars="DATABASE_URL=your-database-url,NEXTAUTH_SECRET=your-secret"
   ```

## Database Setup

### Google Cloud SQL

1. **Create PostgreSQL instance:**

   ```bash
   gcloud sql instances create perplexigrid-db \
     --database-version=POSTGRES_15 \
     --tier=db-f1-micro \
     --region=us-central1
   ```

2. **Create database:**

   ```bash
   gcloud sql databases create perplexigrid \
     --instance=perplexigrid-db
   ```

3. **Create user:**

   ```bash
   gcloud sql users create perplexigrid-user \
     --instance=perplexigrid-db \
     --password=your-secure-password
   ```

4. **Get connection string:**
   ```bash
   gcloud sql instances describe perplexigrid-db
   ```

### Run Migrations

After deployment, run database migrations:

```bash
# Using the deployment script
pnpm deploy

# Or manually
pnpm prisma db push
```

## Post-Deployment

### 1. Verify Deployment

- Check that the application loads at your domain
- Test Google OAuth login
- Verify database connectivity
- Test file upload functionality

### 2. Set up Monitoring

- Configure error tracking (Sentry recommended)
- Set up uptime monitoring
- Monitor database performance
- Set up log aggregation

### 3. Configure CDN

For better performance, configure a CDN:

- **Vercel:** Built-in global CDN
- **Cloudflare:** Add your domain to Cloudflare
- **Google Cloud CDN:** Configure with Cloud Load Balancer

## Scaling Considerations

### Database

- Use connection pooling (PgBouncer)
- Consider read replicas for high traffic
- Monitor query performance
- Set up automated backups

### Application

- Use horizontal scaling (multiple instances)
- Implement caching (Redis)
- Optimize images and static assets
- Monitor memory usage

### Storage

- Use Google Cloud Storage for file uploads
- Implement CDN for static assets
- Consider image optimization service

## Security Checklist

- [ ] HTTPS enabled
- [ ] Environment variables secured
- [ ] Database access restricted
- [x] API rate limiting implemented
- [ ] CORS properly configured
- [x] Security headers set (X-Frame-Options, X-Content-Type-Options, Referrer-Policy)
- [ ] Regular security updates

## Troubleshooting

### Common Issues

1. **Database Connection Errors:**

   - Verify DATABASE_URL format
   - Check network connectivity
   - Ensure database user permissions

2. **Authentication Issues:**

   - Verify OAuth redirect URIs
   - Check NEXTAUTH_URL matches domain
   - Ensure Google APIs are enabled

3. **Build Failures:**
   - Check Node.js version compatibility
   - Verify all environment variables are set
   - Review build logs for specific errors

### Logs and Debugging

- **Vercel:** Check function logs in dashboard
- **Railway:** Use `railway logs`
- **Docker:** Use `docker logs container-name`
- **Google Cloud Run:** Check Cloud Logging

## Backup and Recovery

### Database Backups

```bash
# Create backup
pg_dump $DATABASE_URL > backup.sql

# Restore backup
psql $DATABASE_URL < backup.sql
```

### Automated Backups

Set up automated backups in Google Cloud SQL:

```bash
gcloud sql backups create \
  --instance=perplexigrid-db \
  --description="Manual backup"
```

## Performance Optimization

### Application

- ✅ Next.js static optimization enabled via `next.config.ts`
- ✅ Bundle optimization with tree shaking and code splitting
- ✅ Optimized package imports for UI components and charts
- ✅ Caching strategies implemented (31-day assets, 5-minute API responses)
- Use dynamic imports for large components
- Optimize database queries

### Database

- Add proper indexes
- Use query optimization
- Monitor slow queries
- Consider connection pooling

### Assets

- ✅ Image optimization with WebP/AVIF formats configured
- ✅ Extended image caching (31 days) for performance
- ✅ SWC minification enabled for CSS and JavaScript
- ✅ Compression enabled for all responses
- Use Next.js Image component
- Implement lazy loading
