import { Injectable } from '@nestjs/common';

export interface HttpPostOptions {
  headers?: Record<string, string>;
  timeoutMs?: number;
}

export interface HttpResult {
  status: number;
  ok: boolean;
}

/**
 * Outbound HTTP calls (e.g. webhooks) go through this abstraction,
 * so tests can replace it with a mock instead of calling the network.
 */
export abstract class HttpClient {
  abstract postJson(url: string, body: unknown, options?: HttpPostOptions): Promise<HttpResult>;
}

const DEFAULT_TIMEOUT_MS = 3000;

@Injectable()
export class FetchHttpClient extends HttpClient {
  async postJson(url: string, body: unknown, options: HttpPostOptions = {}): Promise<HttpResult> {
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...options.headers },
      body: JSON.stringify(body),
      redirect: 'error',
      signal: AbortSignal.timeout(options.timeoutMs ?? DEFAULT_TIMEOUT_MS),
    });
    return { status: response.status, ok: response.ok };
  }
}
