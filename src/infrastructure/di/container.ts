import { HealthService } from '../../application/services/HealthService';
import { TYPES } from './types';

export class Container {
  private readonly instances = new Map<symbol, unknown>();

  constructor() {
    const startup_time_ms = Date.now();
    this.instances.set(TYPES.StartupTimeMs, startup_time_ms);
    this.instances.set(TYPES.HealthService, new HealthService(startup_time_ms));
  }

  get<T>(token: symbol): T {
    const instance = this.instances.get(token);
    if (!instance) {
      throw new Error(`No binding found for token: ${token.toString()}`);
    }
    return instance as T;
  }

  getHealthService(): HealthService {
    return this.get<HealthService>(TYPES.HealthService);
  }
}

export const container = new Container();
