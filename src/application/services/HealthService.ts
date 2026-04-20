import * as fs from 'fs';
import * as path from 'path';

export interface HealthResponse {
  status: string;
  uptime_seconds: number;
  timestamp: string;
}

export interface VersionResponse {
  name: string;
  version: string;
  node_version: string;
  commit?: string;
  built_at?: string;
}

export class HealthService {
  private readonly startup_time_ms: number;
  private packageInfo: { name: string; version: string } | null = null;

  constructor(startup_time_ms: number) {
    this.startup_time_ms = startup_time_ms;
  }

  getHealth(): HealthResponse {
    const uptime_seconds = Math.round(process.uptime());
    return {
      status: 'ok',
      uptime_seconds,
      timestamp: new Date().toISOString(),
    };
  }

  getVersion(): VersionResponse {
    const pkg = this.readPackageJson();
    const response: VersionResponse = {
      name: pkg.name,
      version: pkg.version,
      node_version: process.version,
    };

    const commit = process.env.APP_COMMIT_SHA;
    if (commit) {
      response.commit = commit;
    }

    const built_at = process.env.APP_BUILT_AT;
    if (built_at) {
      response.built_at = built_at;
    }

    return response;
  }

  private readPackageJson(): { name: string; version: string } {
    if (this.packageInfo) {
      return this.packageInfo;
    }

    // Try common locations: cwd, and walking up from __dirname
    const candidates = [
      path.resolve(process.cwd(), 'package.json'),
      path.resolve(__dirname, '../../../package.json'),
      path.resolve(__dirname, '../../package.json'),
    ];

    for (const candidate of candidates) {
      try {
        if (fs.existsSync(candidate)) {
          const raw = fs.readFileSync(candidate, 'utf-8');
          const parsed = JSON.parse(raw);
          if (parsed && parsed.name && parsed.version) {
            this.packageInfo = { name: parsed.name, version: parsed.version };
            return this.packageInfo;
          }
        }
      } catch {
        // continue
      }
    }

    this.packageInfo = { name: 'unknown', version: '0.0.0' };
    return this.packageInfo;
  }
}
