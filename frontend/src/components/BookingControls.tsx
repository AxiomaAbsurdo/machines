import React from 'react';
import { Machine } from '../types/machine';

interface BookingControlsProps {
  lockedMachine: Machine | null;
  onBook: (machineId: string) => Promise<boolean>;
  onRelease: (machineId: string) => Promise<boolean>;
  loading: boolean;
}

export const BookingControls: React.FC<BookingControlsProps> = ({
  lockedMachine,
  onBook,
  onRelease,
  loading
}) => {
  if (!lockedMachine) {
    return null;
  }

  const handleBook = async () => {
    await onBook(lockedMachine.id);
  };

  const handleRelease = async () => {
    await onRelease(lockedMachine.id);
  };

  const getRemainingTime = (): string => {
    if (!lockedMachine.lockedUntil) return '';
    
    const now = new Date();
    const lockExpiry = new Date(lockedMachine.lockedUntil);
    const remainingMs = lockExpiry.getTime() - now.getTime();
    
    if (remainingMs <= 0) return 'Expired';
    
    const remainingSeconds = Math.ceil(remainingMs / 1000);
    const minutes = Math.floor(remainingSeconds / 60);
    const seconds = remainingSeconds % 60;
    
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  };

  return (
    <div className="booking-controls">
      <div className="locked-machine-info">
        <h3>Machine {lockedMachine.row + 1}-{lockedMachine.col + 1} is locked for you</h3>
        <p className="lock-timer">Time remaining: {getRemainingTime()}</p>
      </div>
      
      <div className="control-buttons">
        <button
          className="book-button"
          onClick={handleBook}
          disabled={loading}
        >
          {loading ? 'Booking...' : 'Confirm Booking'}
        </button>
        
        <button
          className="release-button"
          onClick={handleRelease}
          disabled={loading}
        >
          {loading ? 'Releasing...' : 'Release Lock'}
        </button>
      </div>
    </div>
  );
};
