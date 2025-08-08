import React from 'react';
import { Machine } from '../types/machine';

interface MachineCellProps {
  machine: Machine;
  isSelected: boolean;
  isMyLock: boolean;
  onSelect: (machineId: string) => void;
  disabled: boolean;
}

export const MachineCell: React.FC<MachineCellProps> = ({
  machine,
  isSelected,
  isMyLock,
  onSelect,
  disabled
}) => {
  const getStatusColor = (): string => {
    switch (machine.status) {
      case 'available':
        return '#4ade80'; // green-400
      case 'locked':
        return '#fbbf24'; // amber-400
      case 'booked':
        return '#f87171'; // red-400
      default:
        return '#9ca3af'; // gray-400
    }
  };

  const getStatusText = (): string => {
    switch (machine.status) {
      case 'available':
        return 'Available';
      case 'locked':
        return isMyLock ? 'Your Lock' : 'Locked';
      case 'booked':
        return 'Booked';
      default:
        return 'Unknown';
    }
  };

  const isClickable = machine.status === 'available' && !disabled;

  const handleClick = () => {
    if (isClickable) {
      onSelect(machine.id);
    }
  };

  return (
    <div
      className={`machine-cell ${isSelected ? 'selected' : ''} ${isClickable ? 'clickable' : ''}`}
      style={{
        backgroundColor: getStatusColor(),
        opacity: disabled && !isMyLock ? 0.6 : 1,
      }}
      onClick={handleClick}
      role="button"
      tabIndex={isClickable ? 0 : -1}
      aria-label={`Machine ${machine.row + 1}-${machine.col + 1}: ${getStatusText()}`}
      onKeyDown={(e) => {
        if ((e.key === 'Enter' || e.key === ' ') && isClickable) {
          e.preventDefault();
          handleClick();
        }
      }}
    >
      <div className="machine-id">
        {machine.row + 1}-{machine.col + 1}
      </div>
      <div className="machine-status">
        {getStatusText()}
      </div>
    </div>
  );
};
