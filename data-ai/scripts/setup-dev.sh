#!/bin/bash

# PerplexiGrid Development Setup Script
# This script sets up the development environment

set -e

echo "🛠️ Setting up PerplexiGrid development environment..."

# Check if .env.local exists
if [ ! -f ".env.local" ]; then
  echo "📝 Creating .env.local from template..."
  cp .env.example .env.local
  echo "⚠️ Please edit .env.local with your actual configuration values"
else
  echo "✅ .env.local already exists"
fi

# Install dependencies
echo "📦 Installing dependencies..."
pnpm install

# Generate Prisma client
echo "🔧 Generating Prisma client..."
pnpm prisma generate

# Check if database is accessible
echo "🗄️ Checking database connection..."
if pnpm prisma db push --accept-data-loss; then
  echo "✅ Database connection successful"
else
  echo "❌ Database connection failed"
  echo "Please check your DATABASE_URL in .env.local"
  echo "For local development, you can start PostgreSQL with:"
  echo "  docker-compose up postgres -d"
  exit 1
fi

echo "🎉 Development environment setup complete!"
echo ""
echo "Next steps:"
echo "1. Edit .env.local with your configuration"
echo "2. Set up Google OAuth credentials"
echo "3. Run 'pnpm dev' to start the development server"