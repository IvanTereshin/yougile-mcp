import { YougileApiError, YougileNetworkError } from './errors.js';

export type QueryValue = string | number | boolean | undefined | null;

export interface RequestOptions {
  query?: Record<string, QueryValue>;
  body?: unknown;
  signal?: AbortSignal;
}

export interface HttpClientOptions {
  baseUrl: string;
  apiKey: string;
  timeoutMs: number;
  maxRetries: number;
  /** Injectable for tests. Defaults to global `fetch`. */
  fetchImpl?: typeof fetch;
  /** Injectable for tests. Defaults to a real `setTimeout` sleep. */
  sleep?: (ms: number) => Promise<void>;
}

const RETRYABLE_STATUS = new Set([429, 500, 502, 503, 504]);

const defaultSleep = (ms: number): Promise<void> =>
  new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Thin, typed HTTP layer over the YouGile REST API.
 *
 * Responsibilities:
 *  - bearer auth + JSON encoding
 *  - per-request timeout via AbortController
 *  - automatic retries with exponential backoff + jitter for transient
 *    failures (429 / 5xx / network), honouring `Retry-After`
 *  - mapping non-2xx responses to {@link YougileApiError}
 */
export class HttpClient {
  private readonly baseUrl: string;
  private readonly apiKey: string;
  private readonly timeoutMs: number;
  private readonly maxRetries: number;
  private readonly fetchImpl: typeof fetch;
  private readonly sleep: (ms: number) => Promise<void>;

  constructor(opts: HttpClientOptions) {
    this.baseUrl = opts.baseUrl.replace(/\/+$/, '');
    this.apiKey = opts.apiKey;
    this.timeoutMs = opts.timeoutMs;
    this.maxRetries = opts.maxRetries;
    this.fetchImpl = opts.fetchImpl ?? fetch;
    this.sleep = opts.sleep ?? defaultSleep;
  }

  async request<T>(method: string, path: string, options: RequestOptions = {}): Promise<T> {
    const url = this.buildUrl(path, options.query);
    const headers: Record<string, string> = {
      Authorization: `Bearer ${this.apiKey}`,
      Accept: 'application/json',
    };
    if (options.body !== undefined) {
      headers['Content-Type'] = 'application/json';
    }

    let lastError: unknown;
    for (let attempt = 0; attempt <= this.maxRetries; attempt++) {
      try {
        return await this.attempt<T>(method, url, path, headers, options);
      } catch (err) {
        lastError = err;
        const retryable = this.isRetryable(err);
        if (!retryable || attempt === this.maxRetries) {
          throw err;
        }
        await this.sleep(this.backoffMs(attempt, err));
      }
    }
    // Unreachable, but satisfies the type checker.
    throw lastError instanceof Error ? lastError : new Error('Request failed');
  }

  private async attempt<T>(
    method: string,
    url: string,
    path: string,
    headers: Record<string, string>,
    options: RequestOptions,
  ): Promise<T> {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), this.timeoutMs);
    const signal = options.signal
      ? anySignal([options.signal, controller.signal])
      : controller.signal;

    let response: Response;
    try {
      response = await this.fetchImpl(url, {
        method,
        headers,
        signal,
        ...(options.body !== undefined ? { body: JSON.stringify(options.body) } : {}),
      });
    } catch (err) {
      throw new YougileNetworkError(`Network error on ${method} ${path}`, err);
    } finally {
      clearTimeout(timeout);
    }

    const text = await response.text();
    const parsed = text.length > 0 ? safeJsonParse(text) : undefined;

    if (!response.ok) {
      throw new YougileApiError({ status: response.status, method, path, body: parsed ?? text });
    }

    return parsed as T;
  }

  private buildUrl(path: string, query?: Record<string, QueryValue>): string {
    const normalisedPath = path.startsWith('/') ? path : `/${path}`;
    const url = new URL(this.baseUrl + normalisedPath);
    if (query) {
      for (const [key, value] of Object.entries(query)) {
        if (value !== undefined && value !== null) {
          url.searchParams.set(key, String(value));
        }
      }
    }
    return url.toString();
  }

  private isRetryable(err: unknown): boolean {
    if (err instanceof YougileNetworkError) return true;
    if (err instanceof YougileApiError) return RETRYABLE_STATUS.has(err.status);
    return false;
  }

  /** Exponential backoff with jitter; honours `Retry-After` when present. */
  private backoffMs(attempt: number, err: unknown): number {
    if (err instanceof YougileApiError && err.status === 429) {
      const retryAfter = retryAfterMs(err.body);
      if (retryAfter !== undefined) return retryAfter;
    }
    const base = 300 * 2 ** attempt;
    const jitter = base * 0.25 * Math.random();
    return Math.min(base + jitter, 10_000);
  }
}

function safeJsonParse(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

function retryAfterMs(body: unknown): number | undefined {
  if (typeof body === 'object' && body !== null && 'retryAfter' in body) {
    const value = Number(body.retryAfter);
    if (Number.isFinite(value)) return value * 1000;
  }
  return undefined;
}

/** Combine multiple AbortSignals into one (Node 18 lacks AbortSignal.any). */
function anySignal(signals: AbortSignal[]): AbortSignal {
  const controller = new AbortController();
  for (const signal of signals) {
    if (signal.aborted) {
      controller.abort(signal.reason);
      break;
    }
    signal.addEventListener('abort', () => controller.abort(signal.reason), {
      once: true,
    });
  }
  return controller.signal;
}
