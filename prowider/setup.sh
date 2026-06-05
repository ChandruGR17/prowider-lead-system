#!/bin/bash
set -e

echo "🚀 Prowider Setup"
echo "================="

# Check Node
if ! command -v node &>/dev/null; then
  echo "❌ Node.js not found. Install Node.js 18+ first."
  exit 1
fi

# Check docker
if command -v docker &>/dev/null && command -v docker-compose &>/dev/null; then
  echo "✓ Docker found. Starting PostgreSQL..."
  docker-compose up -d
  echo "  Waiting for PostgreSQL to be ready..."
  sleep 4
else
  echo "⚠ Docker not found. Make sure PostgreSQL is running on localhost:5432"
  echo "  Database: prowider, User: postgres, Password: postgres"
fi

echo ""
echo "📦 Installing dependencies..."
npm install

echo ""
echo "🔧 Generating Prisma client..."
PRISMA_ENGINES_CHECKSUM_IGNORE_MISSING=1 npx prisma generate

echo ""
echo "🗄️ Pushing database schema..."
npx prisma db push

echo ""
echo "🌱 Seeding database..."
npx prisma db seed

echo ""
echo "✅ Setup complete!"
echo ""
echo "Start the dev server:"
echo "  npm run dev"
echo ""
echo "Then visit:"
echo "  http://localhost:3000           — Home"
echo "  http://localhost:3000/request-service  — Customer form"
echo "  http://localhost:3000/dashboard         — Provider dashboard"
echo "  http://localhost:3000/test-tools        — Testing panel"
