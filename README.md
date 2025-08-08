# Machine Booking Grid

A web-based machine booking system for fitness classes, similar to an airplane seat selection system. Users can select, lock, and book physical fitness machines from a responsive 5x5 grid interface.

## Features

- **5x5 Machine Grid**: Interactive grid showing machine availability
- **Real-time Status**: Machines show as Available (green), Locked (yellow), or Booked (red)
- **2-minute Lock**: Selected machines are locked for 2 minutes while user decides
- **Mobile Responsive**: Works on desktop, tablet, and mobile devices
- **Embeddable**: Designed to work as a webview or iframe
- **Race Condition Protection**: Backend prevents conflicts when multiple users select the same machine
- **Auto-refresh**: Polls for updates every 2 seconds to show real-time changes

## Technology Stack

- **Frontend**: React 18 + TypeScript + Vite
- **Backend**: Node.js + Express + TypeScript
- **Database**: PostgreSQL
- **Documentation**: Docusaurus
- **Development**: Docker Compose for local setup

## Quick Start

### Prerequisites

- Node.js 18+ and npm
- Docker and Docker Compose (recommended)

### Option 1: Docker Compose (Recommended)

1. Clone the repository
2. Run the application:

```bash
docker-compose up --build
```

3. Access the application:
   - Frontend: http://localhost:3000
   - Backend API: http://localhost:3001
   - Documentation: http://localhost:3002
   - Health check: http://localhost:3001/health

### Option 2: Local Development

1. **Start PostgreSQL**:
```bash
# Using Docker
docker run --name postgres-booking -e POSTGRES_DB=booking_grid -e POSTGRES_USER=postgres -e POSTGRES_PASSWORD=postgres -p 5432:5432 -d postgres:15-alpine
```

2. **Install dependencies**:
```bash
npm install
cd backend && npm install
cd ../frontend && npm install
cd ../docs && npm install
```

3. **Start the backend**:
```bash
cd backend
npm run dev
```

4. **Start the frontend** (in a new terminal):
```bash
cd frontend
npm run dev
```

5. **Start the documentation** (in a new terminal):
```bash
cd docs
npm start
```

6. Access the application:
   - Frontend: http://localhost:3000
   - Documentation: http://localhost:3002

## API Endpoints

- `GET /api/machines` - Get all machines and their status
- `POST /api/machines/:id/lock` - Lock a machine for 2 minutes
- `POST /api/machines/:id/book` - Confirm booking of a locked machine
- `POST /api/machines/:id/release` - Release a machine lock
- `GET /health` - Health check endpoint

## Architecture

### Frontend Architecture
- **React Functional Components**: Using hooks for state management
- **Custom Hook (`useMachines`)**: Centralized state and API communication
- **Responsive Design**: CSS Grid for the 5x5 layout with mobile-first approach
- **Real-time Updates**: Polling mechanism to refresh machine status
- **Session Management**: Simple session ID generation for user identification

### Backend Architecture
- **Express REST API**: Clean separation of routes and business logic
- **Database Layer**: PostgreSQL with connection pooling
- **Race Condition Protection**: Database transactions for atomic operations
- **Automatic Cleanup**: Expired locks are automatically released
- **Error Handling**: Comprehensive error responses and logging

### Database Schema
```sql
machines (
  id VARCHAR(36) PRIMARY KEY,
  row_num INTEGER NOT NULL,
  col_num INTEGER NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'available',
  locked_by VARCHAR(36),
  locked_until TIMESTAMP,
  booked_by VARCHAR(36),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
)
```

## Usage

1. **View Grid**: See the 5x5 grid of machines with color-coded status
2. **Select Machine**: Click on an available (green) machine to lock it
3. **Lock Confirmation**: Machine turns yellow and shows 2-minute countdown
4. **Confirm or Release**: Use the controls to either book the machine or release the lock
5. **Real-time Updates**: See other users' actions reflected in real-time

## Documentation

Comprehensive documentation is available at http://localhost:3002 when running locally, or visit the [online documentation](https://your-docs-url.com).

The documentation includes:
- **Getting Started Guide** - Step-by-step setup instructions
- **Architecture Overview** - System design and components
- **API Reference** - Complete REST API documentation
- **Frontend Guide** - React components and development
- **Backend Guide** - Express server and database
- **Deployment Guide** - Production deployment instructions

## Testing

```bash
# Run backend tests
cd backend && npm test

# Run frontend tests
cd frontend && npm test
```

## Known Limitations

1. **Session Management**: Uses simple client-side session IDs (not production-ready authentication)
2. **Real-time Updates**: Uses polling instead of WebSockets (could be optimized)
3. **Persistence**: No user accounts or booking history
4. **Scalability**: Single database instance (would need clustering for production)
5. **Security**: No authentication or authorization (demo purposes only)

## Future Improvements

Given more time, I would implement:

1. **WebSocket Integration**: Real-time updates without polling
2. **User Authentication**: Proper login system with JWT tokens
3. **Booking History**: Track user bookings and usage patterns
4. **Admin Interface**: Manage machines, view analytics, handle conflicts
5. **Notification System**: Email/SMS confirmations and reminders
6. **Load Testing**: Performance optimization for concurrent users
7. **Comprehensive Testing**: Integration tests, E2E tests, load tests
8. **Monitoring**: Logging, metrics, and health monitoring
9. **Deployment**: Production-ready containerization and CI/CD

## Development Notes

- **TypeScript**: Strict typing throughout both frontend and backend
- **Functional Programming**: Emphasis on pure functions and immutable state
- **Error Handling**: Graceful degradation and user-friendly error messages
- **Accessibility**: Keyboard navigation and screen reader support
- **Performance**: Optimized re-renders and efficient API calls

## License

This project is for demonstration purposes only.
