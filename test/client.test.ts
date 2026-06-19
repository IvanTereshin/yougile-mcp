import { describe, it, expect, vi } from 'vitest';
import { YougileClient } from '../src/client/yougile.js';

function makeClient(): { client: YougileClient; fetchImpl: ReturnType<typeof vi.fn> } {
  const fetchImpl = vi.fn().mockResolvedValue(
    new Response(JSON.stringify({ id: 'new-id' }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    }),
  );
  const client = new YougileClient({
    baseUrl: 'https://example.test/api-v2',
    apiKey: 'k',
    timeoutMs: 1000,
    maxRetries: 0,
    fetchImpl,
  });
  return { client, fetchImpl };
}

function call(fetchImpl: ReturnType<typeof vi.fn>): {
  method: string;
  url: string;
  body?: unknown;
} {
  const [url, init] = fetchImpl.mock.calls.at(-1) as [string, RequestInit];
  return {
    url,
    method: init.method as string,
    body: typeof init.body === 'string' ? (JSON.parse(init.body) as unknown) : undefined,
  };
}

describe('YougileClient resource mapping', () => {
  it('lists tasks with filters as query params', async () => {
    const { client, fetchImpl } = makeClient();
    await client.tasks.list({ columnId: 'c1', limit: 10 });
    const c = call(fetchImpl);
    expect(c.method).toBe('GET');
    const u = new URL(c.url);
    expect(u.pathname).toBe('/api-v2/tasks');
    expect(u.searchParams.get('columnId')).toBe('c1');
    expect(u.searchParams.get('limit')).toBe('10');
  });

  it('gets a task by id with encoding', async () => {
    const { client, fetchImpl } = makeClient();
    await client.tasks.get('a b/c');
    const c = call(fetchImpl);
    expect(c.method).toBe('GET');
    expect(c.url).toBe('https://example.test/api-v2/tasks/a%20b%2Fc');
  });

  it('creates a board via POST with body', async () => {
    const { client, fetchImpl } = makeClient();
    await client.boards.create({ title: 'B', projectId: 'p1' });
    const c = call(fetchImpl);
    expect(c.method).toBe('POST');
    expect(c.url).toBe('https://example.test/api-v2/boards');
    expect(c.body).toEqual({ title: 'B', projectId: 'p1' });
  });

  it('updates a column via PUT', async () => {
    const { client, fetchImpl } = makeClient();
    await client.columns.update('col1', { title: 'Renamed' });
    const c = call(fetchImpl);
    expect(c.method).toBe('PUT');
    expect(c.url).toBe('https://example.test/api-v2/columns/col1');
    expect(c.body).toEqual({ title: 'Renamed' });
  });

  it('reads task chat messages from /chats/{id}/messages', async () => {
    const { client, fetchImpl } = makeClient();
    await client.listChatMessages('task-1', { limit: 5 });
    const c = call(fetchImpl);
    const u = new URL(c.url);
    expect(u.pathname).toBe('/api-v2/chats/task-1/messages');
    expect(u.searchParams.get('limit')).toBe('5');
  });

  it('sends a chat message with text body', async () => {
    const { client, fetchImpl } = makeClient();
    await client.sendChatMessage('task-1', 'hello');
    const c = call(fetchImpl);
    expect(c.method).toBe('POST');
    expect(new URL(c.url).pathname).toBe('/api-v2/chats/task-1/messages');
    expect(c.body).toEqual({ text: 'hello' });
  });

  it('reads a company by id', async () => {
    const { client, fetchImpl } = makeClient();
    await client.getCompany('comp-1');
    const c = call(fetchImpl);
    expect(c.method).toBe('GET');
    expect(new URL(c.url).pathname).toBe('/api-v2/companies/comp-1');
  });
});
