import express, { Express } from 'express';
import { createOtpRoutes } from './routes/otpRoutes';

export class ExpressServer {
  private app: Express;

  constructor() {
    this.app = express();
    this.app.use(express.json());
    this.setupRoutes();
  }

  private setupRoutes(): void {
    this.app.use('/otp', createOtpRoutes());
  }

  public getApp(): Express {
    return this.app;
  }

  public listen(port: number, callback?: () => void): void {
    this.app.listen(port, callback);
  }
}
