/**
 * @jest-environment jsdom
 */
import { renderHook, act } from '@testing-library/react';
import { useMachines } from '../useMachines';

// Mock fetch
global.fetch = jest.fn();

const mockMachines = [
  { id: '0-0', row: 0, col: 0, status: 'available' as const },
  { id: '0-1', row: 0, col: 1, status: 'locked' as const, lockedBy: 'other-session' },
  { id: '0-2', row: 0, col: 2, status: 'booked' as const, bookedBy: 'other-session' },
];

describe('useMachines', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (fetch as jest.Mock).mockResolvedValue({
      json: () => Promise.resolve({
        success: true,
        data: mockMachines
      })
    });
  });

  it('should fetch machines on mount', async () => {
    const { result } = renderHook(() => useMachines());

    expect(result.current.loading).toBe(true);
    expect(result.current.machines).toEqual([]);

    // Wait for the effect to complete
    await act(async () => {
      await new Promise(resolve => setTimeout(resolve, 0));
    });

    expect(fetch).toHaveBeenCalledWith('/api/machines');
    expect(result.current.loading).toBe(false);
    expect(result.current.machines).toEqual(mockMachines);
  });

  it('should handle fetch error', async () => {
    (fetch as jest.Mock).mockRejectedValue(new Error('Network error'));

    const { result } = renderHook(() => useMachines());

    await act(async () => {
      await new Promise(resolve => setTimeout(resolve, 0));
    });

    expect(result.current.error).toBe('Network error while fetching machines');
    expect(result.current.loading).toBe(false);
  });

  it('should lock a machine successfully', async () => {
    (fetch as jest.Mock)
      .mockResolvedValueOnce({
        json: () => Promise.resolve({ success: true, data: mockMachines })
      })
      .mockResolvedValueOnce({
        json: () => Promise.resolve({ success: true })
      })
      .mockResolvedValueOnce({
        json: () => Promise.resolve({ success: true, data: mockMachines })
      });

    const { result } = renderHook(() => useMachines());

    await act(async () => {
      await new Promise(resolve => setTimeout(resolve, 0));
    });

    await act(async () => {
      const success = await result.current.lockMachine('0-0');
      expect(success).toBe(true);
    });

    expect(fetch).toHaveBeenCalledWith('/api/machines/0-0/lock', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: expect.stringContaining('sessionId')
    });
  });

  it('should handle lock failure', async () => {
    (fetch as jest.Mock)
      .mockResolvedValueOnce({
        json: () => Promise.resolve({ success: true, data: mockMachines })
      })
      .mockResolvedValueOnce({
        json: () => Promise.resolve({ success: false, error: 'Machine not available' })
      });

    const { result } = renderHook(() => useMachines());

    await act(async () => {
      await new Promise(resolve => setTimeout(resolve, 0));
    });

    await act(async () => {
      const success = await result.current.lockMachine('0-1');
      expect(success).toBe(false);
    });

    expect(result.current.error).toBe('Machine not available');
  });

  it('should identify user\'s locked machine', async () => {
    const sessionId = 'test-session';
    const machinesWithUserLock = [
      ...mockMachines,
      { id: '1-0', row: 1, col: 0, status: 'locked' as const, lockedBy: sessionId }
    ];

    (fetch as jest.Mock).mockResolvedValue({
      json: () => Promise.resolve({
        success: true,
        data: machinesWithUserLock
      })
    });

    const { result } = renderHook(() => useMachines());

    await act(async () => {
      await new Promise(resolve => setTimeout(resolve, 0));
    });

    // Mock the session ID to match
    Object.defineProperty(result.current, 'sessionId', {
      value: sessionId,
      writable: false
    });

    const myLockedMachine = result.current.getMyLockedMachine();
    expect(myLockedMachine?.id).toBe('1-0');
  });
});
