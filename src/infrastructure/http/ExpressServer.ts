import express, { Application } from 'express';
import { container } from '../di/container';
import { createHealthRoutes } from './routes/healthRoutes';

export class ExpressServer {
  private readonly app: Application;
  private readonly port: number;

  constructor(port: number = 3011) {
    this.app = express();
    this.port = port;
    this.configure();
  }

  private configure(): void {
    this.app.use(express.json());

    // Public routes (no auth) — must be registered BEFORE authMiddleware
    const healthService = container.getHealthService();
    this.app.use('/', createHealthRoutes(healthService));

    // authMiddleware would go here, followed by protected routes
    // this.app.use(authMiddleware);
  }

  getApp(): Application {
    return this.app;
  }

  start(): void {
    this.app.listen(this.port, () => {
      // eslint-disable-next-line no-console
      console.log(`Server listening on port ${this.port}`);
    });
  }
}
