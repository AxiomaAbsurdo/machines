# Frontend Guide

The frontend is built with React 18, TypeScript, and Vite, providing a responsive and interactive machine booking interface.

## Technology Stack

- **React 18** - Modern React with hooks and functional components
- **TypeScript** - Type safety and better developer experience
- **Vite** - Fast development server and build tool
- **CSS Grid** - Responsive layout system
- **Jest** - Testing framework

## Project Structure

```
frontend/
├── src/
│   ├── components/          # React components
│   │   ├── BookingGrid.tsx  # Main grid component
│   │   ├── MachineCell.tsx  # Individual machine cell
│   │   └── Controls.tsx     # Action buttons
│   ├── hooks/               # Custom React hooks
│   │   └── useMachines.ts   # Machine state management
│   ├── types/               # TypeScript type definitions
│   │   └── machine.ts       # Machine-related types
│   ├── utils/               # Utility functions
│   │   └── api.ts           # API communication
│   ├── App.tsx              # Root component
│   ├── App.css              # Global styles
│   └── main.tsx             # Application entry point
├── public/                  # Static assets
├── index.html               # HTML template
└── vite.config.ts           # Vite configuration
```

## Core Components

### BookingGrid Component

The main component that renders the 5x5 machine grid:

```typescript
import React from 'react';
import { Machine } from '../types/machine';
import { MachineCell } from './MachineCell';
import './BookingGrid.css';

interface BookingGridProps {
  machines: Machine[];
  onMachineClick: (machineId: string) => void;
  selectedMachine?: string;
  loading?: boolean;
}

export const BookingGrid: React.FC<BookingGridProps> = ({
  machines,
  onMachineClick,
  selectedMachine,
  loading = false
}) => {
  return (
    <div className="booking-grid">
      <h1>Machine Booking Grid</h1>
      {loading ? (
        <div className="loading">Loading machines...</div>
      ) : (
        <div className="grid">
          {machines.map((machine) => (
            <MachineCell
              key={machine.id}
              machine={machine}
              onClick={() => onMachineClick(machine.id)}
              isSelected={selectedMachine === machine.id}
            />
          ))}
        </div>
      )}
    </div>
  );
};
```

### MachineCell Component

Individual machine cell with status-based styling:

```typescript
import React from 'react';
import { Machine } from '../types/machine';
import './MachineCell.css';

interface MachineCellProps {
  machine: Machine;
  onClick: () => void;
  isSelected: boolean;
}

export const MachineCell: React.FC<MachineCellProps> = ({
  machine,
  onClick,
  isSelected
}) => {
  const getStatusClass = () => {
    switch (machine.status) {
      case 'available': return 'available';
      case 'locked': return 'locked';
      case 'booked': return 'booked';
      default: return 'available';
    }
  };

  const isClickable = machine.status === 'available';

  return (
    <button
      className={`machine-cell ${getStatusClass()} ${isSelected ? 'selected' : ''}`}
      onClick={onClick}
      disabled={!isClickable}
      aria-label={`Machine ${machine.id} - ${machine.status}`}
    >
      <span className="machine-id">{machine.id}</span>
      <span className="machine-status">{machine.status}</span>
      {machine.status === 'locked' && machine.lockedUntil && (
        <CountdownTimer until={new Date(machine.lockedUntil)} />
      )}
    </button>
  );
};
```

## Custom Hooks

### useMachines Hook

Centralized state management for machine data:

```typescript
import { useState, useEffect, useCallback } from 'react';
import { Machine, ApiResponse } from '../types/machine';
import { api } from '../utils/api';

export const useMachines = () => {
  const [machines, setMachines] = useState<Machine[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [sessionId] = useState(() => generateSessionId());

  // Fetch machines from API
  const fetchMachines = useCallback(async () => {
    try {
      const response = await api.getMachines();
      if (response.success) {
        setMachines(response.data || []);
        setError(null);
      } else {
        setError(response.error || 'Failed to fetch machines');
      }
    } catch (err) {
      setError('Network error');
    } finally {
      setLoading(false);
    }
  }, []);

  // Lock a machine
  const lockMachine = useCallback(async (machineId: string) => {
    try {
      const response = await api.lockMachine(machineId, sessionId);
      if (response.success) {
        await fetchMachines(); // Refresh data
        return true;
      } else {
        setError(response.error || 'Failed to lock machine');
        return false;
      }
    } catch (err) {
      setError('Network error');
      return false;
    }
  }, [sessionId, fetchMachines]);

  // Book a machine
  const bookMachine = useCallback(async (machineId: string) => {
    try {
      const response = await api.bookMachine(machineId, sessionId);
      if (response.success) {
        await fetchMachines();
        return true;
      } else {
        setError(response.error || 'Failed to book machine');
        return false;
      }
    } catch (err) {
      setError('Network error');
      return false;
    }
  }, [sessionId, fetchMachines]);

  // Release a machine
  const releaseMachine = useCallback(async (machineId: string) => {
    try {
      const response = await api.releaseMachine(machineId, sessionId);
      if (response.success) {
        await fetchMachines();
        return true;
      } else {
        setError(response.error || 'Failed to release machine');
        return false;
      }
    } catch (err) {
      setError('Network error');
      return false;
    }
  }, [sessionId, fetchMachines]);

  // Auto-refresh every 2 seconds
  useEffect(() => {
    fetchMachines();
    const interval = setInterval(fetchMachines, 2000);
    return () => clearInterval(interval);
  }, [fetchMachines]);

  return {
    machines,
    loading,
    error,
    sessionId,
    lockMachine,
    bookMachine,
    releaseMachine,
    refetch: fetchMachines
  };
};

// Generate a simple session ID
const generateSessionId = (): string => {
  return `session-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
};
```

## Styling and Responsive Design

### CSS Grid Layout

The machine grid uses CSS Grid for responsive layout:

```css
.grid {
  display: grid;
  grid-template-columns: repeat(5, 1fr);
  gap: 8px;
  max-width: 500px;
  margin: 0 auto;
  padding: 20px;
}

/* Mobile responsive */
@media (max-width: 480px) {
  .grid {
    grid-template-columns: repeat(2, 1fr);
    gap: 6px;
    padding: 10px;
  }
}

@media (max-width: 320px) {
  .grid {
    grid-template-columns: 1fr;
  }
}
```

### Machine Cell Styling

Status-based styling for visual feedback:

```css
.machine-cell {
  aspect-ratio: 1;
  border: 2px solid #ddd;
  border-radius: 8px;
  background: #f9f9f9;
  cursor: pointer;
  transition: all 0.2s ease;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  font-size: 12px;
  font-weight: bold;
}

.machine-cell.available {
  background: #d4edda;
  border-color: #28a745;
  color: #155724;
}

.machine-cell.locked {
  background: #fff3cd;
  border-color: #ffc107;
  color: #856404;
}

.machine-cell.booked {
  background: #f8d7da;
  border-color: #dc3545;
  color: #721c24;
  cursor: not-allowed;
}

.machine-cell:hover:not(:disabled) {
  transform: scale(1.05);
  box-shadow: 0 2px 8px rgba(0,0,0,0.1);
}

.machine-cell:disabled {
  opacity: 0.7;
  cursor: not-allowed;
}
```

## State Management

### Local State Pattern

The application uses React's built-in state management:

- **Component State**: Local UI state (selected machine, loading states)
- **Custom Hooks**: Shared business logic (machine operations)
- **Context**: Not used (simple enough for prop drilling)

### Data Flow

```
API ←→ useMachines Hook ←→ BookingGrid Component ←→ MachineCell Components
```

## Performance Optimizations

### React Optimizations

```typescript
// Memoized components for expensive renders
const MachineCell = React.memo<MachineCellProps>(({ machine, onClick, isSelected }) => {
  // Component implementation
});

// Optimized re-renders with proper dependencies
const machineClickHandler = useCallback((machineId: string) => {
  if (selectedMachine === machineId) {
    // Handle deselection or action
  } else {
    setSelectedMachine(machineId);
  }
}, [selectedMachine]);
```

### Bundle Optimization

Vite automatically handles:
- **Tree Shaking**: Remove unused code
- **Code Splitting**: Lazy load components
- **Asset Optimization**: Compress images and fonts
- **Modern JavaScript**: ES modules for modern browsers

## Testing

### Component Testing

```typescript
import { render, screen, fireEvent } from '@testing-library/react';
import { MachineCell } from '../MachineCell';
import { Machine } from '../../types/machine';

describe('MachineCell', () => {
  const mockMachine: Machine = {
    id: '0-0',
    row: 0,
    col: 0,
    status: 'available'
  };

  it('renders machine information', () => {
    render(
      <MachineCell 
        machine={mockMachine} 
        onClick={jest.fn()} 
        isSelected={false} 
      />
    );
    
    expect(screen.getByText('0-0')).toBeInTheDocument();
    expect(screen.getByText('available')).toBeInTheDocument();
  });

  it('calls onClick when clicked', () => {
    const mockOnClick = jest.fn();
    render(
      <MachineCell 
        machine={mockMachine} 
        onClick={mockOnClick} 
        isSelected={false} 
      />
    );
    
    fireEvent.click(screen.getByRole('button'));
    expect(mockOnClick).toHaveBeenCalledTimes(1);
  });
});
```

### Hook Testing

```typescript
import { renderHook, act } from '@testing-library/react';
import { useMachines } from '../useMachines';

// Mock API
jest.mock('../../utils/api');

describe('useMachines', () => {
  it('fetches machines on mount', async () => {
    const { result } = renderHook(() => useMachines());
    
    expect(result.current.loading).toBe(true);
    
    // Wait for async operations
    await act(async () => {
      await new Promise(resolve => setTimeout(resolve, 0));
    });
    
    expect(result.current.loading).toBe(false);
    expect(result.current.machines).toHaveLength(25);
  });
});
```

## Development Workflow

### Running the Frontend

```bash
# Development server with hot reloading
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview

# Run tests
npm test

# Run tests in watch mode
npm run test:watch
```

### Environment Configuration

Vite automatically loads environment variables:

```env
# .env.local
VITE_API_URL=http://localhost:3001
VITE_POLLING_INTERVAL=2000
```

Access in code:
```typescript
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001';
```

## Accessibility

### ARIA Labels

```typescript
<button
  aria-label={`Machine ${machine.id} - ${machine.status}`}
  aria-pressed={isSelected}
  role="gridcell"
>
```

### Keyboard Navigation

```typescript
const handleKeyDown = (event: KeyboardEvent) => {
  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault();
    onClick();
  }
};
```

### Screen Reader Support

- Semantic HTML elements
- Proper ARIA labels
- Status announcements for state changes
- Focus management for keyboard users
