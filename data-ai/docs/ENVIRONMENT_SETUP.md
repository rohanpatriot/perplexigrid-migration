# Environment Setup Guide

This guide explains how to set up the environment variables and configuration for the PerplexiGrid application.

## Required Environment Variables

### Database Configuration

```bash
# Google Cloud SQL PostgreSQL connection string
# Format: postgresql://USER:PASSWORD@HOST:PORT/DATABASE?schema=SCHEMA
DATABASE_URL="postgresql://username:password@host:5432/database?schema=public"
```

**For Google Cloud SQL:**
- Replace `username` with your database user
- Replace `password` with your database password
- Replace `host` with your Cloud SQL instance connection name or IP
- Replace `database` with your database name

### NextAuth.js Configuration

```bash
# NextAuth.js URL (should match your deployment URL)
NEXTAUTH_URL="https://your-domain.com"  # Production
NEXTAUTH_URL="http://localhost:3000"    # Development

# NextAuth.js secret (generate a random string)
NEXTAUTH_SECRET="your-nextauth-secret-key-here"
```

**Generate NEXTAUTH_SECRET:**
```bash
openssl rand -base64 32
```

### Google OAuth Configuration

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select an existing one
3. Enable the Google+ API
4. Go to "Credentials" and create OAuth 2.0 Client IDs
5. Add authorized redirect URIs:
   - Development: `http://localhost:3000/api/auth/callback/google`
   - Production: `https://your-domain.com/api/auth/callback/google`

```bash
GOOGLE_CLIENT_ID="your-google-oauth-client-id"
GOOGLE_CLIENT_SECRET="your-google-oauth-client-secret"
```

### Google Cloud Configuration

```bash
# Your Google Cloud Project ID
GOOGLE_CLOUD_PROJECT_ID="your-google-cloud-project-id"

# Google Cloud region (default: us-central1)
GOOGLE_CLOUD_LOCATION="us-central1"

# Google Cloud Storage bucket name
GOOGLE_CLOUD_STORAGE_BUCKET="your-storage-bucket-name"
```

### Google Cloud Service Account

**Option 1: Service Account Key File**
```bash
# Path to your service account key file
GOOGLE_CLOUD_KEY_FILE="/path/to/service-account-key.json"
```

**Option 2: Base64 Encoded Key (recommended for deployment)**
```bash
# Base64 encoded service account key
GOOGLE_CLOUD_CREDENTIALS_BASE64="base64-encoded-service-account-key"
```

To create a base64 encoded key:
```bash
base64 -i /path/to/service-account-key.json
```

### AI Integration

```bash
# Perplexity API key (get from https://www.perplexity.ai/settings/api)
PERPLEXITY_API_KEY="your-perplexity-api-key"
```

### Optional Development Variables

```bash
# Environment (development, production, test)
NODE_ENV="development"

# Enable debug logging
DEBUG="true"
```

## Setup Instructions

### 1. Development Setup

1. Copy the example environment file:
   ```bash
   cp .env.example .env.local
   ```

2. Fill in all the required values in `.env.local`

3. Set up your local PostgreSQL database or use Google Cloud SQL

4. Run database migrations:
   ```bash
   pnpm prisma db push
   ```

### 2. Production Setup

1. Set environment variables in your deployment platform (Vercel, Railway, etc.)

2. Ensure your `NEXTAUTH_URL` matches your production domain

3. Use base64 encoded service account credentials for Google Cloud

4. Run database migrations in production:
   ```bash
   pnpm prisma db push
   ```

## Google Cloud Services Setup

### 1. Google Cloud SQL

1. Create a PostgreSQL instance in Google Cloud SQL
2. Create a database for the application
3. Create a user with appropriate permissions
4. Note the connection details for `DATABASE_URL`

### 2. Google Cloud Storage

1. Create a storage bucket for file uploads
2. Set appropriate permissions (private bucket with service account access)
3. Note the bucket name for `GOOGLE_CLOUD_STORAGE_BUCKET`

### 3. Service Account

1. Create a service account in Google Cloud Console
2. Grant the following roles:
   - Cloud SQL Client
   - Storage Object Admin
   - Vertex AI User (for Gemini integration)
3. Generate and download a JSON key file
4. Either use the file path or encode it as base64

## Security Considerations

- Never commit `.env.local` or `.env` files to version control
- Use strong, randomly generated secrets
- Rotate API keys and secrets regularly
- Use least-privilege access for service accounts
- Enable audit logging in Google Cloud

## Troubleshooting

### Database Connection Issues

- Verify your `DATABASE_URL` format
- Check if your IP is whitelisted in Google Cloud SQL
- Ensure the database user has proper permissions

### Authentication Issues

- Verify OAuth redirect URIs match exactly
- Check that Google+ API is enabled
- Ensure `NEXTAUTH_URL` matches your domain

### Google Cloud Issues

- Verify service account permissions
- Check if APIs are enabled (Cloud SQL Admin API, Cloud Storage API)
- Ensure billing is enabled for your Google Cloud project