import { Router, Request, Response } from 'express';
import { HealthService } from '../../../application/services/HealthService';

export function createHealthRoutes(healthService: HealthService): Router {
  const router = Router();

  router.get('/health', (_req: Request, res: Response) => {
    res.status(200).json(healthService.getHealth());
  });

  router.get('/version', (_req: Request, res: Response) => {
    res.status(200).json(healthService.getVersion());
  });

  return router;
}
