import { useState, useEffect, useCallback } from 'react';
import { Machine, ApiResponse, MachineAction } from '../types/machine';

const API_BASE = '/api';
const POLL_INTERVAL = 2000; // Poll every 2 seconds

// Generate a simple session ID for this browser session
const SESSION_ID = `session-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

export function useMachines() {
  const [machines, setMachines] = useState<Machine[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedMachine, setSelectedMachine] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState(false);

  const fetchMachines = useCallback(async () => {
    try {
      const response = await fetch(`${API_BASE}/machines`);
      const result: ApiResponse<Machine[]> = await response.json();
      
      if (result.success && result.data) {
        setMachines(result.data);
        setError(null);
      } else {
        setError(result.error || 'Failed to fetch machines');
      }
    } catch (err) {
      setError('Network error while fetching machines');
      console.error('Fetch error:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  const performAction = useCallback(async (action: MachineAction): Promise<boolean> => {
    setActionLoading(true);
    setError(null);

    try {
      const response = await fetch(`${API_BASE}/machines/${action.machineId}/${action.type}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ sessionId: SESSION_ID }),
      });

      const result: ApiResponse = await response.json();

      if (result.success) {
        // Refresh machines after successful action
        await fetchMachines();
        return true;
      } else {
        setError(result.error || `Failed to ${action.type} machine`);
        return false;
      }
    } catch (err) {
      setError(`Network error while ${action.type}ing machine`);
      console.error('Action error:', err);
      return false;
    } finally {
      setActionLoading(false);
    }
  }, [fetchMachines]);

  const lockMachine = useCallback(async (machineId: string): Promise<boolean> => {
    const success = await performAction({ type: 'lock', machineId });
    if (success) {
      setSelectedMachine(machineId);
    }
    return success;
  }, [performAction]);

  const bookMachine = useCallback(async (machineId: string): Promise<boolean> => {
    const success = await performAction({ type: 'book', machineId });
    if (success) {
      setSelectedMachine(null);
    }
    return success;
  }, [performAction]);

  const releaseMachine = useCallback(async (machineId: string): Promise<boolean> => {
    const success = await performAction({ type: 'release', machineId });
    if (success) {
      setSelectedMachine(null);
    }
    return success;
  }, [performAction]);

  const getMyLockedMachine = useCallback((): Machine | null => {
    return machines.find(machine => 
      machine.status === 'locked' && machine.lockedBy === SESSION_ID
    ) || null;
  }, [machines]);

  // Initial fetch and polling
  useEffect(() => {
    fetchMachines();
    const interval = setInterval(fetchMachines, POLL_INTERVAL);
    return () => clearInterval(interval);
  }, [fetchMachines]);

  // Update selected machine based on current locks
  useEffect(() => {
    const myLockedMachine = getMyLockedMachine();
    if (myLockedMachine) {
      setSelectedMachine(myLockedMachine.id);
    } else if (selectedMachine) {
      // Check if our selected machine is no longer locked by us
      const machine = machines.find(m => m.id === selectedMachine);
      if (!machine || machine.status !== 'locked' || machine.lockedBy !== SESSION_ID) {
        setSelectedMachine(null);
      }
    }
  }, [machines, selectedMachine, getMyLockedMachine]);

  return {
    machines,
    loading,
    error,
    selectedMachine,
    actionLoading,
    lockMachine,
    bookMachine,
    releaseMachine,
    getMyLockedMachine,
    sessionId: SESSION_ID,
  };
}
