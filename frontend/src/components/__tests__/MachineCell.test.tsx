/**
 * @jest-environment jsdom
 */
import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { MachineCell } from '../MachineCell';
import { Machine } from '../../types/machine';

const mockMachine: Machine = {
  id: '0-0',
  row: 0,
  col: 0,
  status: 'available',
};

describe('MachineCell', () => {
  const mockOnSelect = jest.fn();

  beforeEach(() => {
    mockOnSelect.mockClear();
  });

  it('renders machine information correctly', () => {
    render(
      <MachineCell
        machine={mockMachine}
        isSelected={false}
        isMyLock={false}
        onSelect={mockOnSelect}
        disabled={false}
      />
    );

    expect(screen.getByText('1-1')).toBeInTheDocument(); // row+1, col+1
    expect(screen.getByText('Available')).toBeInTheDocument();
  });

  it('calls onSelect when clicked and available', () => {
    render(
      <MachineCell
        machine={mockMachine}
        isSelected={false}
        isMyLock={false}
        onSelect={mockOnSelect}
        disabled={false}
      />
    );

    const cell = screen.getByRole('button');
    fireEvent.click(cell);

    expect(mockOnSelect).toHaveBeenCalledWith('0-0');
  });

  it('does not call onSelect when disabled', () => {
    render(
      <MachineCell
        machine={mockMachine}
        isSelected={false}
        isMyLock={false}
        onSelect={mockOnSelect}
        disabled={true}
      />
    );

    const cell = screen.getByRole('button');
    fireEvent.click(cell);

    expect(mockOnSelect).not.toHaveBeenCalled();
  });

  it('shows correct status for locked machine', () => {
    const lockedMachine: Machine = {
      ...mockMachine,
      status: 'locked',
      lockedBy: 'other-session',
    };

    render(
      <MachineCell
        machine={lockedMachine}
        isSelected={false}
        isMyLock={false}
        onSelect={mockOnSelect}
        disabled={false}
      />
    );

    expect(screen.getByText('Locked')).toBeInTheDocument();
  });

  it('shows "Your Lock" for user\'s locked machine', () => {
    const lockedMachine: Machine = {
      ...mockMachine,
      status: 'locked',
      lockedBy: 'user-session',
    };

    render(
      <MachineCell
        machine={lockedMachine}
        isSelected={false}
        isMyLock={true}
        onSelect={mockOnSelect}
        disabled={false}
      />
    );

    expect(screen.getByText('Your Lock')).toBeInTheDocument();
  });

  it('shows correct status for booked machine', () => {
    const bookedMachine: Machine = {
      ...mockMachine,
      status: 'booked',
      bookedBy: 'other-session',
    };

    render(
      <MachineCell
        machine={bookedMachine}
        isSelected={false}
        isMyLock={false}
        onSelect={mockOnSelect}
        disabled={false}
      />
    );

    expect(screen.getByText('Booked')).toBeInTheDocument();
  });
});
