import React from 'react';
import { MachineCell } from './MachineCell';
import { BookingControls } from './BookingControls';
import { useMachines } from '../hooks/useMachines';

export const BookingGrid: React.FC = () => {
  const {
    machines,
    loading,
    error,
    selectedMachine,
    actionLoading,
    lockMachine,
    bookMachine,
    releaseMachine,
    getMyLockedMachine,
    sessionId,
  } = useMachines();

  const myLockedMachine = getMyLockedMachine();

  const handleMachineSelect = async (machineId: string) => {
    if (actionLoading) return;
    await lockMachine(machineId);
  };

  const createGrid = () => {
    const grid: React.ReactNode[][] = [];
    
    for (let row = 0; row < 5; row++) {
      grid[row] = [];
      for (let col = 0; col < 5; col++) {
        const machine = machines.find(m => m.row === row && m.col === col);
        
        if (machine) {
          const isSelected = selectedMachine === machine.id;
          const isMyLock = machine.status === 'locked' && machine.lockedBy === sessionId;
          
          grid[row][col] = (
            <MachineCell
              key={machine.id}
              machine={machine}
              isSelected={isSelected}
              isMyLock={isMyLock}
              onSelect={handleMachineSelect}
              disabled={actionLoading}
            />
          );
        } else {
          // Placeholder for missing machine data
          grid[row][col] = (
            <div key={`${row}-${col}`} className="machine-cell loading">
              Loading...
            </div>
          );
        }
      }
    }
    
    return grid;
  };

  if (loading && machines.length === 0) {
    return (
      <div className="booking-grid-container">
        <div className="loading-state">
          <p>Loading machines...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="booking-grid-container">
      <header className="grid-header">
        <h1>Machine Booking</h1>
        <p>Select an available machine to reserve it for 2 minutes</p>
      </header>

      {error && (
        <div className="error-message">
          <p>⚠️ {error}</p>
        </div>
      )}

      <div className="booking-grid">
        {createGrid().map((row, rowIndex) => (
          <div key={rowIndex} className="grid-row">
            {row}
          </div>
        ))}
      </div>

      <BookingControls
        lockedMachine={myLockedMachine}
        onBook={bookMachine}
        onRelease={releaseMachine}
        loading={actionLoading}
      />

      <div className="legend">
        <div className="legend-item">
          <div className="legend-color available"></div>
          <span>Available</span>
        </div>
        <div className="legend-item">
          <div className="legend-color locked"></div>
          <span>Locked</span>
        </div>
        <div className="legend-item">
          <div className="legend-color booked"></div>
          <span>Booked</span>
        </div>
      </div>

      <footer className="grid-footer">
        <p>Session ID: {sessionId}</p>
      </footer>
    </div>
  );
};
