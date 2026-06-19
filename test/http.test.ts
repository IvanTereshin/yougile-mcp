import { describe, it, expect, vi } from 'vitest';
import { HttpClient } from '../src/client/http.js';
import { YougileApiError, YougileNetworkError } from '../src/client/errors.js';

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

interface ClientParts {
  client: HttpClient;
  fetchImpl: ReturnType<typeof vi.fn>;
  sleeps: number[];
}

function makeClient(fetchImpl: ReturnType<typeof vi.fn>, maxRetries = 3): ClientParts {
  const sleeps: number[] = [];
  const client = new HttpClient({
    baseUrl: 'https://example.test/api-v2',
    apiKey: 'secret-key',
    timeoutMs: 1000,
    maxRetries,
    fetchImpl,
    sleep: (ms) => {
      sleeps.push(ms);
      return Promise.resolve();
    },
  });
  return { client, fetchImpl, sleeps };
}

describe('HttpClient', () => {
  it('performs a successful GET and parses JSON', async () => {
    const fetchImpl = vi.fn().mockResolvedValue(jsonResponse({ ok: true }));
    const { client } = makeClient(fetchImpl);

    const result = await client.request<{ ok: boolean }>('GET', '/projects');

    expect(result).toEqual({ ok: true });
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });

  it('sends bearer auth and serialises the body for writes', async () => {
    const fetchImpl = vi.fn().mockResolvedValue(jsonResponse({ id: 'x' }));
    const { client } = makeClient(fetchImpl);

    await client.request('POST', '/tasks', { body: { title: 'Hi' } });

    const [url, init] = fetchImpl.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('https://example.test/api-v2/tasks');
    expect(init.method).toBe('POST');
    expect((init.headers as Record<string, string>).Authorization).toBe('Bearer secret-key');
    expect((init.headers as Record<string, string>)['Content-Type']).toBe('application/json');
    expect(init.body).toBe(JSON.stringify({ title: 'Hi' }));
  });

  it('builds query strings and omits undefined/null values', async () => {
    const fetchImpl = vi.fn().mockResolvedValue(jsonResponse({}));
    const { client } = makeClient(fetchImpl);

    await client.request('GET', '/tasks', {
      query: { columnId: 'c1', limit: 50, archived: false, title: undefined, x: null },
    });

    const [url] = fetchImpl.mock.calls[0] as [string];
    const parsed = new URL(url);
    expect(parsed.searchParams.get('columnId')).toBe('c1');
    expect(parsed.searchParams.get('limit')).toBe('50');
    expect(parsed.searchParams.get('archived')).toBe('false');
    expect(parsed.searchParams.has('title')).toBe(false);
    expect(parsed.searchParams.has('x')).toBe(false);
  });

  it('retries on 5xx then succeeds', async () => {
    const fetchImpl = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse({ message: 'boom' }, 500))
      .mockResolvedValueOnce(jsonResponse({ message: 'again' }, 503))
      .mockResolvedValueOnce(jsonResponse({ ok: true }));
    const { client, sleeps } = makeClient(fetchImpl);

    const result = await client.request<{ ok: boolean }>('GET', '/projects');

    expect(result).toEqual({ ok: true });
    expect(fetchImpl).toHaveBeenCalledTimes(3);
    expect(sleeps).toHaveLength(2);
  });

  it('honours retryAfter on 429', async () => {
    const fetchImpl = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse({ retryAfter: 2 }, 429))
      .mockResolvedValueOnce(jsonResponse({ ok: true }));
    const { client, sleeps } = makeClient(fetchImpl);

    await client.request('GET', '/projects');

    expect(sleeps[0]).toBe(2000);
  });

  it('does not retry 4xx client errors', async () => {
    const fetchImpl = vi.fn().mockResolvedValue(jsonResponse({ message: 'bad request' }, 400));
    const { client } = makeClient(fetchImpl);

    await expect(client.request('GET', '/projects')).rejects.toBeInstanceOf(YougileApiError);
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });

  it('exposes status and message on YougileApiError', async () => {
    const fetchImpl = vi.fn().mockResolvedValue(jsonResponse({ message: 'nope' }, 404));
    const { client } = makeClient(fetchImpl);

    await expect(client.request('GET', '/projects/x')).rejects.toMatchObject({
      status: 404,
      message: expect.stringContaining('nope'),
    });
  });

  it('retries network errors then throws YougileNetworkError', async () => {
    const fetchImpl = vi.fn().mockRejectedValue(new Error('ECONNRESET'));
    const { client, sleeps } = makeClient(fetchImpl, 2);

    await expect(client.request('GET', '/projects')).rejects.toBeInstanceOf(YougileNetworkError);
    expect(fetchImpl).toHaveBeenCalledTimes(3);
    expect(sleeps).toHaveLength(2);
  });
});
