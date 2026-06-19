import { describe, it, expect, vi, afterEach } from 'vitest';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import { createServer } from '../src/server.js';
import type { Config } from '../src/config.js';

const config: Config = {
  apiKey: 'test-key',
  baseUrl: 'https://example.test/api-v2',
  timeoutMs: 1000,
  maxRetries: 0,
  transport: 'stdio',
  httpPort: 3000,
};

async function connectClient(): Promise<Client> {
  const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
  const server = createServer(config);
  await server.connect(serverTransport);
  const client = new Client({ name: 'test-client', version: '0.0.0' });
  await client.connect(clientTransport);
  return client;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('MCP server wiring', () => {
  it('registers the full tool surface', async () => {
    const client = await connectClient();
    const { tools } = await client.listTools();
    const names = tools.map((t) => t.name);

    expect(tools.length).toBeGreaterThanOrEqual(40);
    expect(names).toContain('yougile_tasks_create');
    expect(names).toContain('yougile_chat_send_message');
    expect(names).toContain('yougile_company_get');
    // every tool is namespaced and documented
    for (const tool of tools) {
      expect(tool.name.startsWith('yougile_')).toBe(true);
      expect(tool.description ?? '').not.toBe('');
    }
  });

  it('registers prompts and resources', async () => {
    const client = await connectClient();
    const { prompts } = await client.listPrompts();
    const { resources } = await client.listResources();
    const { resourceTemplates } = await client.listResourceTemplates();

    expect(prompts.map((p) => p.name)).toEqual(
      expect.arrayContaining(['triage_board', 'standup_report', 'find_stale_tasks']),
    );
    expect(resources.map((r) => r.name)).toEqual(expect.arrayContaining(['projects', 'users']));
    expect(resourceTemplates.length).toBeGreaterThanOrEqual(1);
  });

  it('executes a tool call end-to-end against a stubbed API', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({ paging: { count: 1 }, content: [{ id: 'p1', title: 'Demo' }] }),
        {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        },
      ),
    );
    vi.stubGlobal('fetch', fetchMock);

    const client = await connectClient();
    const result = await client.callTool({
      name: 'yougile_projects_list',
      arguments: { limit: 2 },
    });

    expect(result.isError ?? false).toBe(false);
    const content = result.content as { type: string; text: string }[];
    expect(content[0]?.text ?? '').toContain('Demo');
    expect(fetchMock).toHaveBeenCalledOnce();
  });

  it('renders a prompt with arguments', async () => {
    const client = await connectClient();
    const prompt = await client.getPrompt({ name: 'triage_board', arguments: { boardId: 'b-42' } });
    const text = prompt.messages[0]?.content as { type: string; text: string };
    expect(text.text).toContain('b-42');
  });
});
