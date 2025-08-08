# Backend Guide

The backend is built with Node.js, Express, and TypeScript, providing a robust REST API for machine booking operations.

## Technology Stack

- **Node.js** - JavaScript runtime
- **Express** - Web framework
- **TypeScript** - Type safety and modern JavaScript features
- **PostgreSQL** - Relational database with ACID compliance
- **Jest** - Testing framework
- **tsx** - TypeScript execution for development

## Project Structure

```
backend/
├── src/
│   ├── routes/              # API route handlers
│   │   └── machines.ts      # Machine-related endpoints
│   ├── database.ts          # Database connection and queries
│   ├── server.ts            # Express server setup
│   └── types.ts             # TypeScript type definitions
├── dist/                    # Compiled JavaScript (production)
├── package.json             # Dependencies and scripts
└── tsconfig.json            # TypeScript configuration
```

## Core Components

### Express Server Setup

```typescript
// src/server.ts
import express from 'express';
import cors from 'cors';
import { Database } from './database';
import { createMachinesRouter } from './routes/machines';

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(express.json());

// Initialize database
const db = new Database();

// Routes
app.use('/api/machines', createMachinesRouter(db));

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Error handling middleware
app.use((err: Error, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error('Unhandled error:', err);
  res.status(500).json({
    success: false,
    error: 'Internal server error'
  });
});

// Start server
app.listen(PORT, async () => {
  await db.initialize();
  console.log(`Server running on port ${PORT}`);
});
```

### Database Layer

The database layer handles PostgreSQL connections and queries:

```typescript
// src/database.ts
import { Pool, PoolClient } from 'pg';
import { Machine, MachineStatus } from './types';

export class Database {
  private pool: Pool;

  constructor() {
    this.pool = new Pool({
      host: process.env.DB_HOST || 'localhost',
      port: parseInt(process.env.DB_PORT || '5432'),
      database: process.env.DB_NAME || 'booking_grid',
      user: process.env.DB_USER || 'postgres',
      password: process.env.DB_PASSWORD || 'postgres',
    });
  }

  async initialize(): Promise<void> {
    const client = await this.pool.connect();
    try {
      // Create table if not exists
      await client.query(`
        CREATE TABLE IF NOT EXISTS machines (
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
      `);

      // Initialize 5x5 grid if empty
      const { rows } = await client.query('SELECT COUNT(*) FROM machines');
      if (parseInt(rows[0].count) === 0) {
        await this.initializeMachines(client);
      }
    } finally {
      client.release();
    }
  }

  private async initializeMachines(client: PoolClient): Promise<void> {
    const machines = [];
    for (let row = 0; row < 5; row++) {
      for (let col = 0; col < 5; col++) {
        machines.push([`${row}-${col}`, row, col, 'available']);
      }
    }

    const values = machines.map((_, i) => 
      `($${i * 4 + 1}, $${i * 4 + 2}, $${i * 4 + 3}, $${i * 4 + 4})`
    ).join(', ');

    await client.query(
      `INSERT INTO machines (id, row_num, col_num, status) VALUES ${values}`,
      machines.flat()
    );
  }

  async getAllMachines(): Promise<Machine[]> {
    const client = await this.pool.connect();
    try {
      // Clean up expired locks first
      await this.cleanupExpiredLocks(client);

      const { rows } = await client.query(`
        SELECT id, row_num as row, col_num as col, status, 
               locked_by, locked_until, booked_by
        FROM machines 
        ORDER BY row_num, col_num
      `);

      return rows.map(row => ({
        id: row.id,
        row: row.row,
        col: row.col,
        status: row.status as MachineStatus,
        lockedBy: row.locked_by,
        lockedUntil: row.locked_until,
        bookedBy: row.booked_by,
      }));
    } finally {
      client.release();
    }
  }

  async lockMachine(machineId: string, sessionId: string): Promise<Machine | null> {
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');

      // Check if machine is available
      const { rows } = await client.query(
        'SELECT * FROM machines WHERE id = $1 FOR UPDATE',
        [machineId]
      );

      if (rows.length === 0) {
        await client.query('ROLLBACK');
        return null;
      }

      const machine = rows[0];
      if (machine.status !== 'available') {
        await client.query('ROLLBACK');
        return null;
      }

      // Lock the machine for 2 minutes
      const lockUntil = new Date(Date.now() + 2 * 60 * 1000);
      await client.query(
        `UPDATE machines 
         SET status = 'locked', locked_by = $1, locked_until = $2, updated_at = CURRENT_TIMESTAMP
         WHERE id = $3`,
        [sessionId, lockUntil, machineId]
      );

      await client.query('COMMIT');

      return {
        id: machineId,
        row: machine.row_num,
        col: machine.col_num,
        status: 'locked',
        lockedBy: sessionId,
        lockedUntil: lockUntil,
      };
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  private async cleanupExpiredLocks(client: PoolClient): Promise<void> {
    await client.query(`
      UPDATE machines 
      SET status = 'available', locked_by = NULL, locked_until = NULL, updated_at = CURRENT_TIMESTAMP
      WHERE status = 'locked' AND locked_until < CURRENT_TIMESTAMP
    `);
  }
}
```

### API Routes

Machine-related endpoints:

```typescript
// src/routes/machines.ts
import { Router } from 'express';
import { Database } from '../database';
import { LockMachineRequest, BookMachineRequest, ReleaseMachineRequest } from '../types';

export const createMachinesRouter = (db: Database): Router => {
  const router = Router();

  // GET /api/machines - Get all machines
  router.get('/', async (req, res) => {
    try {
      const machines = await db.getAllMachines();
      res.json({
        success: true,
        data: machines
      });
    } catch (error) {
      console.error('Error fetching machines:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch machines'
      });
    }
  });

  // POST /api/machines/:id/lock - Lock a machine
  router.post('/:id/lock', async (req, res) => {
    try {
      const { id } = req.params;
      const { sessionId }: LockMachineRequest = req.body;

      if (!sessionId) {
        return res.status(400).json({
          success: false,
          error: 'Session ID is required'
        });
      }

      const machine = await db.lockMachine(id, sessionId);
      
      if (!machine) {
        return res.status(400).json({
          success: false,
          error: 'Machine is not available'
        });
      }

      res.json({
        success: true,
        data: machine
      });
    } catch (error) {
      console.error('Error locking machine:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to lock machine'
      });
    }
  });

  // POST /api/machines/:id/book - Book a machine
  router.post('/:id/book', async (req, res) => {
    try {
      const { id } = req.params;
      const { sessionId }: BookMachineRequest = req.body;

      if (!sessionId) {
        return res.status(400).json({
          success: false,
          error: 'Session ID is required'
        });
      }

      const machine = await db.bookMachine(id, sessionId);
      
      if (!machine) {
        return res.status(400).json({
          success: false,
          error: 'Machine is not locked by this session'
        });
      }

      res.json({
        success: true,
        data: machine
      });
    } catch (error) {
      console.error('Error booking machine:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to book machine'
      });
    }
  });

  return router;
};
```

## Database Schema

### Machine Table

```sql
CREATE TABLE machines (
  id VARCHAR(36) PRIMARY KEY,           -- Machine identifier (e.g., "0-0")
  row_num INTEGER NOT NULL,             -- Row position (0-4)
  col_num INTEGER NOT NULL,             -- Column position (0-4)
  status VARCHAR(20) NOT NULL DEFAULT 'available', -- Current status
  locked_by VARCHAR(36),                -- Session ID of locker
  locked_until TIMESTAMP,               -- Lock expiration time
  booked_by VARCHAR(36),                -- Session ID of booker
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

### Indexes

```sql
-- Index for efficient status queries
CREATE INDEX idx_machines_status ON machines(status);

-- Index for cleanup operations
CREATE INDEX idx_machines_locked_until ON machines(locked_until) 
WHERE status = 'locked';
```

## Business Logic

### State Transitions

```
available → locked (2-minute timer)
locked → booked (permanent)
locked → available (timeout or release)
```

### Race Condition Prevention

```typescript
// Using database transactions for atomic operations
async lockMachine(machineId: string, sessionId: string): Promise<Machine | null> {
  const client = await this.pool.connect();
  try {
    await client.query('BEGIN');
    
    // SELECT FOR UPDATE prevents concurrent modifications
    const { rows } = await client.query(
      'SELECT * FROM machines WHERE id = $1 FOR UPDATE',
      [machineId]
    );
    
    // Check availability and update atomically
    if (rows[0]?.status === 'available') {
      await client.query(
        'UPDATE machines SET status = $1, locked_by = $2 WHERE id = $3',
        ['locked', sessionId, machineId]
      );
      await client.query('COMMIT');
      return updatedMachine;
    } else {
      await client.query('ROLLBACK');
      return null;
    }
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}
```

### Automatic Cleanup

```typescript
// Clean up expired locks
private async cleanupExpiredLocks(client: PoolClient): Promise<void> {
  await client.query(`
    UPDATE machines 
    SET status = 'available', locked_by = NULL, locked_until = NULL
    WHERE status = 'locked' AND locked_until < CURRENT_TIMESTAMP
  `);
}
```

## Error Handling

### Structured Error Responses

```typescript
interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
}

// Success response
res.json({
  success: true,
  data: machine
});

// Error response
res.status(400).json({
  success: false,
  error: 'Machine is not available'
});
```

### Global Error Handler

```typescript
app.use((err: Error, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error('Unhandled error:', err);
  
  // Don't expose internal errors in production
  const message = process.env.NODE_ENV === 'production' 
    ? 'Internal server error' 
    : err.message;
    
  res.status(500).json({
    success: false,
    error: message
  });
});
```

## Testing

### Unit Tests

```typescript
// src/__tests__/database.test.ts
import { Database } from '../database';

describe('Database', () => {
  let db: Database;

  beforeEach(async () => {
    db = new Database();
    await db.initialize();
  });

  afterEach(async () => {
    await db.cleanup();
  });

  it('should initialize 25 machines', async () => {
    const machines = await db.getAllMachines();
    expect(machines).toHaveLength(25);
    expect(machines.every(m => m.status === 'available')).toBe(true);
  });

  it('should lock an available machine', async () => {
    const machine = await db.lockMachine('0-0', 'session-123');
    expect(machine).toBeTruthy();
    expect(machine?.status).toBe('locked');
    expect(machine?.lockedBy).toBe('session-123');
  });

  it('should not lock an unavailable machine', async () => {
    await db.lockMachine('0-0', 'session-123');
    const result = await db.lockMachine('0-0', 'session-456');
    expect(result).toBeNull();
  });
});
```

### Integration Tests

```typescript
// src/__tests__/routes.test.ts
import request from 'supertest';
import { app } from '../server';

describe('Machine Routes', () => {
  it('GET /api/machines should return all machines', async () => {
    const response = await request(app)
      .get('/api/machines')
      .expect(200);

    expect(response.body.success).toBe(true);
    expect(response.body.data).toHaveLength(25);
  });

  it('POST /api/machines/:id/lock should lock a machine', async () => {
    const response = await request(app)
      .post('/api/machines/0-0/lock')
      .send({ sessionId: 'test-session' })
      .expect(200);

    expect(response.body.success).toBe(true);
    expect(response.body.data.status).toBe('locked');
  });
});
```

## Performance Considerations

### Connection Pooling

```typescript
// Efficient database connection management
const pool = new Pool({
  host: process.env.DB_HOST,
  port: parseInt(process.env.DB_PORT || '5432'),
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  max: 20,                    // Maximum connections
  idleTimeoutMillis: 30000,   // Close idle connections
  connectionTimeoutMillis: 2000, // Connection timeout
});
```

### Query Optimization

```typescript
// Use prepared statements for repeated queries
const GET_MACHINES_QUERY = `
  SELECT id, row_num as row, col_num as col, status, 
         locked_by, locked_until, booked_by
  FROM machines 
  ORDER BY row_num, col_num
`;

// Use indexes for efficient lookups
const LOCK_MACHINE_QUERY = `
  UPDATE machines 
  SET status = $1, locked_by = $2, locked_until = $3
  WHERE id = $4 AND status = 'available'
`;
```

## Security

### Input Validation

```typescript
import { body, param, validationResult } from 'express-validator';

// Validate machine ID format
const validateMachineId = param('id').matches(/^\d-\d$/).withMessage('Invalid machine ID format');

// Validate session ID
const validateSessionId = body('sessionId').isUUID().withMessage('Invalid session ID');

router.post('/:id/lock', 
  validateMachineId,
  validateSessionId,
  (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        error: 'Validation failed',
        details: errors.array()
      });
    }
    next();
  },
  lockMachineHandler
);
```

### Environment Variables

```typescript
// Use environment variables for sensitive configuration
const config = {
  port: process.env.PORT || 3001,
  database: {
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '5432'),
    name: process.env.DB_NAME || 'booking_grid',
    user: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD || 'postgres',
  },
  cors: {
    origin: process.env.CORS_ORIGIN || '*',
  }
};
```

## Development Workflow

### Scripts

```json
{
  "scripts": {
    "dev": "tsx watch src/server.ts",
    "build": "tsc",
    "start": "node dist/server.js",
    "test": "jest",
    "test:watch": "jest --watch"
  }
}
```

### Environment Setup

```bash
# Development
npm run dev

# Production build
npm run build
npm start

# Testing
npm test
npm run test:watch
```
