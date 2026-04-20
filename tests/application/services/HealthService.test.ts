import { HealthService } from '../../../src/application/services/HealthService';

describe('HealthService', () => {
  describe('getHealth', () => {
    it('returns the correct shape', () => {
      const svc = new HealthService(Date.now());
      const result = svc.getHealth();

      expect(result.status).toBe('ok');
      expect(typeof result.uptime_seconds).toBe('number');
      expect(Number.isInteger(result.uptime_seconds)).toBe(true);
      expect(result.uptime_seconds).toBeGreaterThanOrEqual(0);
      expect(typeof result.timestamp).toBe('string');
      expect(new Date(result.timestamp).toISOString()).toBe(result.timestamp);
    });
  });

  describe('getVersion', () => {
    const originalCommit = process.env.APP_COMMIT_SHA;
    const originalBuiltAt = process.env.APP_BUILT_AT;

    afterEach(() => {
      if (originalCommit === undefined) delete process.env.APP_COMMIT_SHA;
      else process.env.APP_COMMIT_SHA = originalCommit;
      if (originalBuiltAt === undefined) delete process.env.APP_BUILT_AT;
      else process.env.APP_BUILT_AT = originalBuiltAt;
    });

    it('reads package.json and includes node_version', () => {
      delete process.env.APP_COMMIT_SHA;
      delete process.env.APP_BUILT_AT;

      const svc = new HealthService(Date.now());
      const result = svc.getVersion();

      expect(typeof result.name).toBe('string');
      expect(result.name.length).toBeGreaterThan(0);
      expect(typeof result.version).toBe('string');
      expect(result.version.length).toBeGreaterThan(0);
      expect(result.node_version).toBe(process.version);
    });

    it('omits commit field when APP_COMMIT_SHA is not set', () => {
      delete process.env.APP_COMMIT_SHA;
      delete process.env.APP_BUILT_AT;

      const svc = new HealthService(Date.now());
      const result = svc.getVersion();

      expect('commit' in result).toBe(false);
      expect('built_at' in result).toBe(false);
    });

    it('merges env vars when present', () => {
      process.env.APP_COMMIT_SHA = 'abc123';
      process.env.APP_BUILT_AT = '2024-01-01T00:00:00Z';

      const svc = new HealthService(Date.now());
      const result = svc.getVersion();

      expect(result.commit).toBe('abc123');
      expect(result.built_at).toBe('2024-01-01T00:00:00Z');
    });
  });
});
