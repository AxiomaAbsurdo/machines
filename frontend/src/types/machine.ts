export type MachineStatus = 'available' | 'locked' | 'booked';

export interface Machine {
  id: string;
  row: number;
  col: number;
  status: MachineStatus;
  lockedBy?: string;
  lockedUntil?: Date;
  bookedBy?: string;
}

export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
}

export interface MachineAction {
  type: 'lock' | 'book' | 'release';
  machineId: string;
}
