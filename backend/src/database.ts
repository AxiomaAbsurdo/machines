import { Pool } from 'pg';
import { Machine, MachineStatus } from './types';

export class Database {
  private pool: Pool;

  constructor() {
    this.pool = new Pool({
      host: process.env.DB_HOST || 'localhost',
      port: parseInt(process.env.DB_PORT || '5432'),
      database: process.env.DB_NAME || 'booking_grid',
      user: process.env.DB_USER || 'postgres',
      password: process.env.DB_PASSWORD || 'postgres',
    });
  }

  async initialize(): Promise<void> {
    const client = await this.pool.connect();
    try {
      await client.query(`
        CREATE TABLE IF NOT EXISTS machines (
          id VARCHAR(36) PRIMARY KEY,
          row_num INTEGER NOT NULL,
          col_num INTEGER NOT NULL,
          status VARCHAR(20) NOT NULL DEFAULT 'available',
          locked_by VARCHAR(36),
          locked_until TIMESTAMP,
          booked_by VARCHAR(36),
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
      `);

      // Initialize 5x5 grid if empty
      const { rows } = await client.query('SELECT COUNT(*) FROM machines');
      if (parseInt(rows[0].count) === 0) {
        const machines = [];
        for (let row = 0; row < 5; row++) {
          for (let col = 0; col < 5; col++) {
            machines.push([
              `${row}-${col}`,
              row,
              col,
              'available'
            ]);
          }
        }

        const values = machines.map((_, i) => 
          `($${i * 4 + 1}, $${i * 4 + 2}, $${i * 4 + 3}, $${i * 4 + 4})`
        ).join(', ');

        await client.query(
          `INSERT INTO machines (id, row_num, col_num, status) VALUES ${values}`,
          machines.flat()
        );
      }
    } finally {
      client.release();
    }
  }

  async getAllMachines(): Promise<Machine[]> {
    const client = await this.pool.connect();
    try {
      // Clean up expired locks first
      await this.cleanupExpiredLocks(client);

      const { rows } = await client.query(`
        SELECT id, row_num as row, col_num as col, status, 
               locked_by, locked_until, booked_by
        FROM machines 
        ORDER BY row_num, col_num
      `);

      return rows.map(row => ({
        id: row.id,
        row: row.row,
        col: row.col,
        status: row.status as MachineStatus,
        lockedBy: row.locked_by,
        lockedUntil: row.locked_until,
        bookedBy: row.booked_by,
      }));
    } finally {
      client.release();
    }
  }

  async lockMachine(machineId: string, sessionId: string): Promise<boolean> {
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');

      // Clean up expired locks first
      await this.cleanupExpiredLocks(client);

      // Check if machine is available
      const { rows } = await client.query(
        'SELECT status FROM machines WHERE id = $1',
        [machineId]
      );

      if (rows.length === 0 || rows[0].status !== 'available') {
        await client.query('ROLLBACK');
        return false;
      }

      // Lock the machine for 2 minutes using database timestamp
      await client.query(
        `UPDATE machines
         SET status = 'locked', locked_by = $1, locked_until = CURRENT_TIMESTAMP + INTERVAL '2 minutes', updated_at = CURRENT_TIMESTAMP
         WHERE id = $2`,
        [sessionId, machineId]
      );

      await client.query('COMMIT');
      return true;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  async bookMachine(machineId: string, sessionId: string): Promise<boolean> {
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');

      // Check if machine is locked by this session
      const { rows } = await client.query(
        'SELECT status, locked_by FROM machines WHERE id = $1',
        [machineId]
      );

      if (rows.length === 0 || rows[0].status !== 'locked' || rows[0].locked_by !== sessionId) {
        await client.query('ROLLBACK');
        return false;
      }

      // Book the machine
      await client.query(
        `UPDATE machines 
         SET status = 'booked', booked_by = $1, locked_by = NULL, locked_until = NULL, updated_at = CURRENT_TIMESTAMP
         WHERE id = $2`,
        [sessionId, machineId]
      );

      await client.query('COMMIT');
      return true;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  async releaseMachine(machineId: string, sessionId: string): Promise<boolean> {
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');

      // Check if machine is locked by this session
      const { rows } = await client.query(
        'SELECT status, locked_by FROM machines WHERE id = $1',
        [machineId]
      );

      if (rows.length === 0 || rows[0].status !== 'locked' || rows[0].locked_by !== sessionId) {
        await client.query('ROLLBACK');
        return false;
      }

      // Release the lock
      await client.query(
        `UPDATE machines 
         SET status = 'available', locked_by = NULL, locked_until = NULL, updated_at = CURRENT_TIMESTAMP
         WHERE id = $1`,
        [machineId]
      );

      await client.query('COMMIT');
      return true;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  private async cleanupExpiredLocks(client: any): Promise<void> {
    await client.query(
      `UPDATE machines
       SET status = 'available', locked_by = NULL, locked_until = NULL, updated_at = CURRENT_TIMESTAMP
       WHERE status = 'locked' AND locked_until < CURRENT_TIMESTAMP`
    );
  }

  async close(): Promise<void> {
    await this.pool.end();
  }
}
