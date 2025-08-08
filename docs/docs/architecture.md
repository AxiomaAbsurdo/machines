# Architecture Overview

The Machine Booking Grid follows a modern three-tier architecture with clear separation of concerns.

## System Architecture

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Frontend      │    │    Backend      │    │   Database      │
│   (React)       │◄──►│   (Express)     │◄──►│ (PostgreSQL)    │
│   Port: 3000    │    │   Port: 3001    │    │   Port: 5432    │
└─────────────────┘    └─────────────────┘    └─────────────────┘
```

## Frontend Architecture

### Technology Stack
- **React 18** with functional components and hooks
- **TypeScript** for type safety
- **Vite** for fast development and building
- **CSS Grid** for responsive 5x5 machine layout

### Key Components

#### `BookingGrid` Component
The main component that renders the 5x5 machine grid:

```typescript
interface BookingGridProps {
  machines: Machine[];
  onMachineClick: (machineId: string) => void;
  selectedMachine?: string;
}
```

#### `useMachines` Hook
Custom hook that manages machine state and API communication:

```typescript
const useMachines = () => {
  const [machines, setMachines] = useState<Machine[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  // Polling logic, API calls, state management
  return { machines, loading, error, lockMachine, bookMachine, releaseMachine };
};
```

### State Management
- **Local State**: React hooks for component state
- **Session Management**: Simple client-side session ID generation
- **Real-time Updates**: Polling every 2 seconds for machine status

### Responsive Design
- **Mobile-first**: CSS Grid adapts from 2x2 on mobile to 5x5 on desktop
- **Touch-friendly**: Large tap targets for mobile devices
- **Accessibility**: Keyboard navigation and screen reader support

## Backend Architecture

### Technology Stack
- **Node.js** with Express framework
- **TypeScript** for type safety and better development experience
- **PostgreSQL** with connection pooling
- **CORS** enabled for cross-origin requests

### API Design

#### RESTful Endpoints
```
GET    /api/machines           # Get all machines
POST   /api/machines/:id/lock  # Lock a machine
POST   /api/machines/:id/book  # Book a locked machine
POST   /api/machines/:id/release # Release a machine lock
GET    /health                 # Health check
```

#### Request/Response Format
```typescript
// Standard API Response
interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
}

// Machine Object
interface Machine {
  id: string;
  row: number;
  col: number;
  status: 'available' | 'locked' | 'booked';
  lockedBy?: string;
  lockedUntil?: Date;
  bookedBy?: string;
}
```

### Business Logic

#### Race Condition Protection
- **Database Transactions**: Atomic operations for machine state changes
- **Optimistic Locking**: Check machine status before updating
- **Session Validation**: Ensure only the locking user can book/release

#### Automatic Cleanup
- **Expired Lock Cleanup**: Automatically release locks after 2 minutes
- **Background Jobs**: Periodic cleanup of expired locks

## Database Architecture

### Schema Design

```sql
CREATE TABLE machines (
  id VARCHAR(36) PRIMARY KEY,
  row_num INTEGER NOT NULL,
  col_num INTEGER NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'available',
  locked_by VARCHAR(36),
  locked_until TIMESTAMP,
  booked_by VARCHAR(36),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

### Data Flow

1. **Initialization**: 25 machines (5x5 grid) created on first startup
2. **State Transitions**: 
   - `available` → `locked` (2-minute timer starts)
   - `locked` → `booked` (permanent reservation)
   - `locked` → `available` (timeout or manual release)

### Connection Management
- **Connection Pooling**: Efficient database connection reuse
- **Health Checks**: Database connectivity monitoring
- **Error Handling**: Graceful degradation on database issues

## Security Considerations

### Current Implementation
- **CORS Configuration**: Allows cross-origin requests
- **Input Validation**: Basic request validation
- **Session IDs**: Simple client-generated UUIDs

### Production Recommendations
- **Authentication**: JWT tokens or OAuth integration
- **Authorization**: Role-based access control
- **Rate Limiting**: Prevent API abuse
- **HTTPS**: Encrypted communication
- **Database Security**: Connection encryption, user permissions

## Performance Characteristics

### Frontend Performance
- **Bundle Size**: Optimized with Vite tree-shaking
- **Rendering**: Efficient React re-renders with proper key props
- **Caching**: Browser caching for static assets

### Backend Performance
- **Response Times**: < 100ms for typical operations
- **Concurrency**: Handles multiple simultaneous requests
- **Database Queries**: Optimized with proper indexing

### Scalability Considerations
- **Horizontal Scaling**: Stateless backend design
- **Database Scaling**: Read replicas for high-traffic scenarios
- **Caching**: Redis for session management and machine state
- **Load Balancing**: Multiple backend instances

## Monitoring and Observability

### Health Checks
- **Backend Health**: `/health` endpoint with database connectivity
- **Database Health**: Connection pool status monitoring
- **Frontend Health**: Error boundary components

### Logging
- **Structured Logging**: JSON format for easy parsing
- **Error Tracking**: Comprehensive error logging
- **Performance Metrics**: Response time tracking

## Development Workflow

### Code Organization
```
project/
├── frontend/          # React application
│   ├── src/
│   │   ├── components/
│   │   ├── hooks/
│   │   ├── types/
│   │   └── utils/
├── backend/           # Express API
│   ├── src/
│   │   ├── routes/
│   │   ├── database/
│   │   ├── types/
│   │   └── utils/
└── docs/             # Documentation
    ├── docs/
    └── static/
```

### Testing Strategy
- **Unit Tests**: Jest for both frontend and backend
- **Integration Tests**: API endpoint testing
- **E2E Tests**: Planned for critical user flows
- **Type Safety**: TypeScript compilation as first-line testing

## Deployment Architecture

### Development
- **Docker Compose**: Local development environment
- **Hot Reloading**: Vite for frontend, tsx for backend
- **Database**: Local PostgreSQL container

### Production (Recommended)
- **Container Orchestration**: Kubernetes or Docker Swarm
- **Database**: Managed PostgreSQL (AWS RDS, Google Cloud SQL)
- **CDN**: Static asset delivery
- **Load Balancer**: Multiple backend instances
- **Monitoring**: Application performance monitoring (APM)

## Future Enhancements

### Planned Improvements
- **WebSocket Integration**: Real-time updates without polling
- **User Authentication**: Proper user management system
- **Booking History**: Track user booking patterns
- **Admin Interface**: Machine management and analytics
- **Mobile App**: Native mobile application
- **Notification System**: Email/SMS confirmations
