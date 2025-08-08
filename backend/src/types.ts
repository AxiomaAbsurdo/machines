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

export interface LockMachineRequest {
  sessionId: string;
}

export interface BookMachineRequest {
  sessionId: string;
}

export interface ReleaseMachineRequest {
  sessionId: string;
}

export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
}
