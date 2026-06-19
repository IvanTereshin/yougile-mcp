/**
 * Error thrown when the YouGile API returns a non-2xx response.
 * Carries the HTTP status and parsed body so callers (and the MCP layer)
 * can surface actionable messages.
 */
export class YougileApiError extends Error {
  readonly status: number;
  readonly method: string;
  readonly path: string;
  readonly body: unknown;

  constructor(args: { status: number; method: string; path: string; body: unknown }) {
    const apiMessage =
      typeof args.body === 'object' && args.body !== null && 'message' in args.body
        ? String(args.body.message)
        : undefined;
    super(
      `YouGile API ${args.status} on ${args.method} ${args.path}` +
        (apiMessage ? `: ${apiMessage}` : ''),
    );
    this.name = 'YougileApiError';
    this.status = args.status;
    this.method = args.method;
    this.path = args.path;
    this.body = args.body;
  }

  /** 4xx errors are caused by the request and should not be retried. */
  get isClientError(): boolean {
    return this.status >= 400 && this.status < 500 && this.status !== 429;
  }
}

/** Error thrown when the request fails at the network/transport level. */
export class YougileNetworkError extends Error {
  override readonly cause: unknown;

  constructor(message: string, cause: unknown) {
    super(message);
    this.name = 'YougileNetworkError';
    this.cause = cause;
  }
}
