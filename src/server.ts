import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { YougileClient } from './client/yougile.js';
import type { Config } from './config.js';
import { registerTools } from './tools/index.js';
import { registerResources } from './resources/index.js';
import { registerPrompts } from './prompts/index.js';

export const SERVER_NAME = 'yougile-mcp';
export const SERVER_VERSION = '0.1.0';

/**
 * Build a fully-configured MCP server: a YouGile client plus all tools,
 * resources and prompts registered. Pure factory — no transport/IO here, which
 * keeps it trivial to instantiate per-request (HTTP) or once (stdio) and to
 * unit-test.
 */
export function createServer(config: Config): McpServer {
  const client = new YougileClient({
    baseUrl: config.baseUrl,
    apiKey: config.apiKey,
    timeoutMs: config.timeoutMs,
    maxRetries: config.maxRetries,
  });

  const server = new McpServer(
    { name: SERVER_NAME, version: SERVER_VERSION },
    { capabilities: { tools: {}, resources: {}, prompts: {} } },
  );

  registerTools(server, client);
  registerResources(server, client);
  registerPrompts(server);

  return server;
}
