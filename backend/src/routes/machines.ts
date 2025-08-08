import { Router, Request, Response } from 'express';
import { Database } from '../database';
import { LockMachineRequest, BookMachineRequest, ReleaseMachineRequest, ApiResponse } from '../types';

export function createMachinesRouter(db: Database): Router {
  const router = Router();

  // GET /api/machines - Get all machines with their status
  router.get('/', async (req: Request, res: Response<ApiResponse>) => {
    try {
      const machines = await db.getAllMachines();
      res.json({
        success: true,
        data: machines
      });
    } catch (error) {
      console.error('Error fetching machines:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch machines'
      });
    }
  });

  // POST /api/machines/:id/lock - Lock a machine
  router.post('/:id/lock', async (req: Request<{ id: string }, ApiResponse, LockMachineRequest>, res: Response<ApiResponse>) => {
    try {
      const { id } = req.params;
      const { sessionId } = req.body;

      if (!sessionId) {
        return res.status(400).json({
          success: false,
          error: 'Session ID is required'
        });
      }

      const success = await db.lockMachine(id, sessionId);
      
      if (success) {
        res.json({
          success: true,
          data: { message: 'Machine locked successfully' }
        });
      } else {
        res.status(409).json({
          success: false,
          error: 'Machine is not available for locking'
        });
      }
    } catch (error) {
      console.error('Error locking machine:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to lock machine'
      });
    }
  });

  // POST /api/machines/:id/book - Book a machine
  router.post('/:id/book', async (req: Request<{ id: string }, ApiResponse, BookMachineRequest>, res: Response<ApiResponse>) => {
    try {
      const { id } = req.params;
      const { sessionId } = req.body;

      if (!sessionId) {
        return res.status(400).json({
          success: false,
          error: 'Session ID is required'
        });
      }

      const success = await db.bookMachine(id, sessionId);
      
      if (success) {
        res.json({
          success: true,
          data: { message: 'Machine booked successfully' }
        });
      } else {
        res.status(409).json({
          success: false,
          error: 'Machine is not locked by this session'
        });
      }
    } catch (error) {
      console.error('Error booking machine:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to book machine'
      });
    }
  });

  // POST /api/machines/:id/release - Release a machine lock
  router.post('/:id/release', async (req: Request<{ id: string }, ApiResponse, ReleaseMachineRequest>, res: Response<ApiResponse>) => {
    try {
      const { id } = req.params;
      const { sessionId } = req.body;

      if (!sessionId) {
        return res.status(400).json({
          success: false,
          error: 'Session ID is required'
        });
      }

      const success = await db.releaseMachine(id, sessionId);
      
      if (success) {
        res.json({
          success: true,
          data: { message: 'Machine lock released successfully' }
        });
      } else {
        res.status(409).json({
          success: false,
          error: 'Machine is not locked by this session'
        });
      }
    } catch (error) {
      console.error('Error releasing machine:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to release machine'
      });
    }
  });

  return router;
}
