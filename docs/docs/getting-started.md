# Getting Started

This guide will help you set up and run the Machine Booking Grid system locally.

## Prerequisites

Before you begin, ensure you have the following installed:

- **Node.js 18+** and npm
- **Docker** and Docker Compose (recommended for database)
- **Git** for version control

## Installation Methods

### Method 1: Docker Compose (Recommended)

The easiest way to get started is using Docker Compose, which handles all dependencies:

```bash
# Clone the repository
git clone https://github.com/AxiomaAbsurdo/machine-booking-grid.git
cd machine-booking-grid

# Start all services
docker-compose up --build
```

This will start:
- **PostgreSQL database** on port 5432
- **Backend API** on port 3001
- **Frontend application** on port 3000

### Method 2: Local Development

For development with hot reloading:

#### 1. Start PostgreSQL Database

```bash
# Using Docker (recommended)
docker run --name postgres-booking \
  -e POSTGRES_DB=booking_grid \
  -e POSTGRES_USER=postgres \
  -e POSTGRES_PASSWORD=postgres \
  -p 5432:5432 \
  -d postgres:15-alpine
```

#### 2. Install Dependencies

```bash
# Install root dependencies
npm install

# Install workspace dependencies
cd backend && npm install
cd ../frontend && npm install
cd ../docs && npm install
```

#### 3. Start Services

```bash
# Start backend (Terminal 1)
cd backend
npm run dev

# Start frontend (Terminal 2)
cd frontend
npm run dev

# Start documentation (Terminal 3)
cd docs
npm start
```

Or use the convenience script:

```bash
# Start all development servers
npm run dev:all
```

## Verification

Once everything is running, verify the setup:

### 1. Check Health Endpoints

```bash
# Backend health check
curl http://localhost:3001/health

# Expected response:
# {"status":"ok","timestamp":"2024-01-01T00:00:00.000Z"}
```

### 2. Test the Frontend

Open http://localhost:3000 in your browser. You should see:
- A 5x5 grid of green (available) machines
- Responsive design that works on mobile
- Ability to click machines to lock them

### 3. Test the API

```bash
# Get all machines
curl http://localhost:3001/api/machines

# Expected response: Array of 25 machine objects
```

## Environment Configuration

### Backend Environment Variables

Create a `.env` file in the `backend` directory:

```env
# Database Configuration
DB_HOST=localhost
DB_PORT=5432
DB_NAME=booking_grid
DB_USER=postgres
DB_PASSWORD=postgres

# Server Configuration
PORT=3001
NODE_ENV=development
```

### Frontend Configuration

The frontend automatically proxies API requests to the backend. No additional configuration needed for development.

## Development Workflow

### Running Tests

```bash
# Run all tests
npm test

# Run backend tests only
npm run test:backend

# Run frontend tests only
npm run test:frontend
```

### Building for Production

```bash
# Build all components
npm run build

# Build individual components
npm run build:backend
npm run build:frontend
npm run build:docs
```

## Troubleshooting

### Common Issues

#### Port Already in Use
If you get port conflicts:

```bash
# Check what's using the port
lsof -i :3000  # or :3001, :5432

# Kill the process
kill -9 <PID>
```

#### Database Connection Issues
Ensure PostgreSQL is running:

```bash
# Check Docker container
docker ps | grep postgres

# Check logs
docker logs postgres-booking
```

#### Node.js Version Issues
Ensure you're using Node.js 18+:

```bash
node --version
# Should show v18.x.x or higher
```

### Getting Help

If you encounter issues:

1. Check the [troubleshooting section](./troubleshooting)
2. Review the [architecture documentation](./architecture)
3. Open an issue on [GitHub](https://github.com/AxiomaAbsurdo/machine-booking-grid/issues)

## Next Steps

Now that you have the system running:

- 📖 **[Architecture Overview](./architecture)** - Understand the system design
- 🔌 **[API Documentation](./api)** - Explore the REST API
- 💻 **[Frontend Guide](./frontend)** - Learn about React components
- ⚙️ **[Backend Guide](./backend)** - Understand the Express server
- 🚀 **[Deployment Guide](./deployment)** - Deploy to production
