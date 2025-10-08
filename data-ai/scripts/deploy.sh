#!/bin/bash

# PerplexiGrid Deployment Script
# This script handles database migrations and deployment tasks

set -e

echo "🚀 Starting PerplexiGrid deployment..."

# Check if required environment variables are set
required_vars=("DATABASE_URL" "NEXTAUTH_SECRET" "GOOGLE_CLIENT_ID" "GOOGLE_CLIENT_SECRET")

for var in "${required_vars[@]}"; do
  if [ -z "${!var}" ]; then
    echo "❌ Error: $var is not set"
    exit 1
  fi
done

echo "✅ Environment variables validated"

# Generate Prisma client
echo "📦 Generating Prisma client..."
pnpm prisma generate

# Run database migrations
echo "🗄️ Running database migrations..."
pnpm prisma db push

# Build the application
echo "🔨 Building application..."
pnpm build

echo "✅ Deployment completed successfully!"

# Optional: Run database seeding
if [ "$SEED_DATABASE" = "true" ]; then
  echo "🌱 Seeding database..."
  pnpm prisma db seed
fi

echo "🎉 PerplexiGrid is ready to go!"