# API Reference

The Machine Booking Grid API provides RESTful endpoints for managing machine bookings.

## Base URL

```
http://localhost:3001
```

## Authentication

Currently, the API uses simple session-based identification. Each client generates a UUID that serves as a session identifier.

:::info
In production, this should be replaced with proper authentication (JWT, OAuth, etc.)
:::

## Data Types

### Machine Object

```typescript
interface Machine {
  id: string;              // Machine identifier (e.g., "0-0", "2-3")
  row: number;             // Row position (0-4)
  col: number;             // Column position (0-4)
  status: MachineStatus;   // Current status
  lockedBy?: string;       // Session ID of user who locked it
  lockedUntil?: Date;      // Lock expiration timestamp
  bookedBy?: string;       // Session ID of user who booked it
}

type MachineStatus = 'available' | 'locked' | 'booked';
```

### API Response Format

```typescript
interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
}
```

## Endpoints

### Get All Machines

Retrieve the current status of all machines in the 5x5 grid.

```http
GET /api/machines
```

#### Response

```json
{
  "success": true,
  "data": [
    {
      "id": "0-0",
      "row": 0,
      "col": 0,
      "status": "available"
    },
    {
      "id": "1-2",
      "row": 1,
      "col": 2,
      "status": "locked",
      "lockedBy": "user-session-123",
      "lockedUntil": "2024-01-01T12:02:00.000Z"
    },
    {
      "id": "2-3",
      "row": 2,
      "col": 3,
      "status": "booked",
      "bookedBy": "user-session-456"
    }
  ]
}
```

#### Status Codes
- `200 OK` - Success
- `500 Internal Server Error` - Database error

---

### Lock Machine

Lock a machine for 2 minutes to reserve it temporarily.

```http
POST /api/machines/:id/lock
```

#### Parameters
- `id` (path) - Machine ID (e.g., "0-0", "2-3")

#### Request Body

```json
{
  "sessionId": "user-session-123"
}
```

#### Response

**Success (200):**
```json
{
  "success": true,
  "data": {
    "id": "1-2",
    "row": 1,
    "col": 2,
    "status": "locked",
    "lockedBy": "user-session-123",
    "lockedUntil": "2024-01-01T12:02:00.000Z"
  }
}
```

**Error (400):**
```json
{
  "success": false,
  "error": "Machine is not available"
}
```

#### Status Codes
- `200 OK` - Machine successfully locked
- `400 Bad Request` - Machine not available or invalid request
- `404 Not Found` - Machine not found
- `500 Internal Server Error` - Database error

---

### Book Machine

Confirm booking of a previously locked machine.

```http
POST /api/machines/:id/book
```

#### Parameters
- `id` (path) - Machine ID

#### Request Body

```json
{
  "sessionId": "user-session-123"
}
```

#### Response

**Success (200):**
```json
{
  "success": true,
  "data": {
    "id": "1-2",
    "row": 1,
    "col": 2,
    "status": "booked",
    "bookedBy": "user-session-123"
  }
}
```

**Error (400):**
```json
{
  "success": false,
  "error": "Machine is not locked by this session"
}
```

#### Status Codes
- `200 OK` - Machine successfully booked
- `400 Bad Request` - Machine not locked by this session
- `404 Not Found` - Machine not found
- `500 Internal Server Error` - Database error

---

### Release Machine

Release a machine lock, making it available again.

```http
POST /api/machines/:id/release
```

#### Parameters
- `id` (path) - Machine ID

#### Request Body

```json
{
  "sessionId": "user-session-123"
}
```

#### Response

**Success (200):**
```json
{
  "success": true,
  "data": {
    "id": "1-2",
    "row": 1,
    "col": 2,
    "status": "available"
  }
}
```

#### Status Codes
- `200 OK` - Machine successfully released
- `400 Bad Request` - Machine not locked by this session
- `404 Not Found` - Machine not found
- `500 Internal Server Error` - Database error

---

### Health Check

Check the health status of the API and database connection.

```http
GET /health
```

#### Response

```json
{
  "status": "ok",
  "timestamp": "2024-01-01T12:00:00.000Z"
}
```

#### Status Codes
- `200 OK` - Service is healthy
- `500 Internal Server Error` - Service is unhealthy

## Error Handling

### Error Response Format

All errors follow a consistent format:

```json
{
  "success": false,
  "error": "Human-readable error message"
}
```

### Common Error Scenarios

#### Machine Not Available
```json
{
  "success": false,
  "error": "Machine is not available"
}
```

#### Invalid Session
```json
{
  "success": false,
  "error": "Machine is not locked by this session"
}
```

#### Machine Not Found
```json
{
  "success": false,
  "error": "Machine not found"
}
```

#### Database Error
```json
{
  "success": false,
  "error": "Internal server error"
}
```

## Rate Limiting

Currently, no rate limiting is implemented. In production, consider:

- **Per-IP limits**: 100 requests per minute
- **Per-session limits**: 10 machine operations per minute
- **Global limits**: Protect against DDoS attacks

## CORS Configuration

The API accepts requests from any origin in development. In production, configure CORS to only allow requests from your frontend domain.

## Example Usage

### JavaScript/TypeScript

```typescript
const API_BASE = 'http://localhost:3001';
const sessionId = 'user-session-123';

// Get all machines
const getMachines = async () => {
  const response = await fetch(`${API_BASE}/api/machines`);
  const result = await response.json();
  return result.data;
};

// Lock a machine
const lockMachine = async (machineId: string) => {
  const response = await fetch(`${API_BASE}/api/machines/${machineId}/lock`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ sessionId }),
  });
  return response.json();
};

// Book a machine
const bookMachine = async (machineId: string) => {
  const response = await fetch(`${API_BASE}/api/machines/${machineId}/book`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ sessionId }),
  });
  return response.json();
};

// Release a machine
const releaseMachine = async (machineId: string) => {
  const response = await fetch(`${API_BASE}/api/machines/${machineId}/release`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ sessionId }),
  });
  return response.json();
};
```

### cURL Examples

```bash
# Get all machines
curl http://localhost:3001/api/machines

# Lock a machine
curl -X POST http://localhost:3001/api/machines/1-2/lock \
  -H "Content-Type: application/json" \
  -d '{"sessionId": "user-session-123"}'

# Book a machine
curl -X POST http://localhost:3001/api/machines/1-2/book \
  -H "Content-Type: application/json" \
  -d '{"sessionId": "user-session-123"}'

# Release a machine
curl -X POST http://localhost:3001/api/machines/1-2/release \
  -H "Content-Type: application/json" \
  -d '{"sessionId": "user-session-123"}'

# Health check
curl http://localhost:3001/health
```
