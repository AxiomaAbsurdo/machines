# Troubleshooting

Common issues and solutions for the Machine Booking Grid system.

## Installation Issues

### Node.js Version Problems

**Problem**: Getting errors about unsupported Node.js version.

**Solution**: Ensure you're using Node.js 18 or higher:

```bash
# Check your Node.js version
node --version

# Should show v18.x.x or higher
# If not, install Node.js 18+ from https://nodejs.org
```

### npm Install Failures

**Problem**: `npm install` fails with permission errors.

**Solution**: 
```bash
# On macOS/Linux, avoid using sudo
# Instead, configure npm to use a different directory
mkdir ~/.npm-global
npm config set prefix '~/.npm-global'
echo 'export PATH=~/.npm-global/bin:$PATH' >> ~/.profile
source ~/.profile

# Then retry
npm install
```

## Development Server Issues

### Port Already in Use

**Problem**: Getting "port already in use" errors.

**Solution**: Find and kill the process using the port:

```bash
# Find what's using port 3000
lsof -i :3000

# Kill the process (replace PID with actual process ID)
kill -9 <PID>

# Or use a different port
npm run dev -- --port 3001
```

### Frontend Won't Connect to Backend

**Problem**: Frontend shows network errors when trying to reach the API.

**Solution**: 
1. Ensure backend is running on port 3001:
   ```bash
   curl http://localhost:3001/health
   ```

2. Check Vite proxy configuration in `frontend/vite.config.ts`:
   ```typescript
   server: {
     proxy: {
       '/api': {
         target: 'http://localhost:3001',
         changeOrigin: true
       }
     }
   }
   ```

## Database Issues

### PostgreSQL Connection Failed

**Problem**: Backend can't connect to PostgreSQL database.

**Solution**:
1. Ensure PostgreSQL is running:
   ```bash
   # If using Docker
   docker ps | grep postgres
   
   # If not running, start it
   docker-compose up postgres
   ```

2. Check connection parameters:
   ```bash
   # Test connection manually
   psql -h localhost -p 5432 -U postgres -d booking_grid
   ```

3. Verify environment variables:
   ```bash
   # In backend directory
   echo $DB_HOST $DB_PORT $DB_NAME $DB_USER
   ```

### Database Schema Issues

**Problem**: Getting database schema errors.

**Solution**: Reset the database:
```bash
# Stop all services
docker-compose down

# Remove database volume
docker volume rm challenge-1_postgres_data

# Restart services (will recreate database)
docker-compose up --build
```

## Docker Issues

### Docker Compose Build Failures

**Problem**: `docker-compose up --build` fails.

**Solution**:
1. Clean Docker cache:
   ```bash
   docker system prune -a
   docker-compose down --volumes
   ```

2. Rebuild from scratch:
   ```bash
   docker-compose build --no-cache
   docker-compose up
   ```

### Container Memory Issues

**Problem**: Containers running out of memory.

**Solution**: Increase Docker memory allocation:
- Docker Desktop: Settings → Resources → Memory (increase to 4GB+)
- Linux: Modify Docker daemon configuration

## API Issues

### 500 Internal Server Error

**Problem**: API endpoints returning 500 errors.

**Solution**:
1. Check backend logs:
   ```bash
   # If using Docker
   docker logs challenge-1_backend_1
   
   # If running locally
   cd backend && npm run dev
   ```

2. Common causes:
   - Database connection issues
   - Missing environment variables
   - Syntax errors in code

### CORS Errors

**Problem**: Browser shows CORS policy errors.

**Solution**: Ensure CORS is properly configured in `backend/src/server.ts`:
```typescript
app.use(cors({
  origin: process.env.CORS_ORIGIN || 'http://localhost:3000',
  credentials: true
}));
```

## Frontend Issues

### White Screen / React Errors

**Problem**: Frontend shows blank page or React errors.

**Solution**:
1. Check browser console for errors
2. Verify all dependencies are installed:
   ```bash
   cd frontend
   rm -rf node_modules package-lock.json
   npm install
   ```

3. Clear browser cache and reload

### TypeScript Compilation Errors

**Problem**: TypeScript compilation fails.

**Solution**:
1. Check TypeScript configuration:
   ```bash
   cd frontend
   npx tsc --noEmit
   ```

2. Update type definitions:
   ```bash
   npm install --save-dev @types/react @types/react-dom
   ```

## Performance Issues

### Slow API Responses

**Problem**: API calls taking too long.

**Solution**:
1. Check database performance:
   ```sql
   -- Connect to database and check slow queries
   SELECT query, mean_time, calls 
   FROM pg_stat_statements 
   ORDER BY mean_time DESC 
   LIMIT 10;
   ```

2. Add database indexes if needed:
   ```sql
   CREATE INDEX idx_machines_status ON machines(status);
   ```

### High Memory Usage

**Problem**: Application using too much memory.

**Solution**:
1. Monitor memory usage:
   ```bash
   # Check Docker container stats
   docker stats
   
   # Check Node.js memory usage
   curl http://localhost:3001/health
   ```

2. Optimize polling interval in frontend:
   ```typescript
   // Increase polling interval from 2s to 5s
   const POLLING_INTERVAL = 5000;
   ```

## Testing Issues

### Tests Failing

**Problem**: Jest tests are failing.

**Solution**:
1. Clear Jest cache:
   ```bash
   npx jest --clearCache
   ```

2. Update test environment:
   ```bash
   # Backend tests
   cd backend
   npm test -- --verbose

   # Frontend tests  
   cd frontend
   npm test -- --verbose
   ```

## Documentation Issues

### Docusaurus Build Errors

**Problem**: Documentation fails to build or start.

**Solution**:
1. Clear Docusaurus cache:
   ```bash
   cd docs
   rm -rf .docusaurus
   npm start
   ```

2. Check for markdown syntax errors in docs files

3. Verify all referenced files exist

## Getting Help

If you're still experiencing issues:

1. **Check the logs**: Always start by checking application logs for error messages
2. **Search existing issues**: Look through GitHub issues for similar problems
3. **Create a new issue**: If you can't find a solution, create a detailed issue report including:
   - Operating system and version
   - Node.js version
   - Docker version (if applicable)
   - Complete error messages
   - Steps to reproduce the problem

## Useful Commands

### Development
```bash
# Start all services
npm run dev:all

# Start individual services
npm run dev:backend
npm run dev:frontend
npm run dev:docs

# Build all services
npm run build
```

### Docker
```bash
# Start with Docker Compose
docker-compose up --build

# View logs
docker-compose logs -f

# Stop services
docker-compose down

# Clean up
docker-compose down --volumes
docker system prune -a
```

### Database
```bash
# Connect to database
docker exec -it challenge-1_postgres_1 psql -U postgres -d booking_grid

# Backup database
docker exec challenge-1_postgres_1 pg_dump -U postgres booking_grid > backup.sql

# Restore database
docker exec -i challenge-1_postgres_1 psql -U postgres booking_grid < backup.sql
```
