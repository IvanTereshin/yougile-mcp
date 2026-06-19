import {
  createServer as createHttpServer,
  type IncomingMessage,
  type ServerResponse,
} from 'node:http';
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import type { Config } from '../config.js';
import { createServer } from '../server.js';

const MCP_PATH = '/mcp';

/**
 * Start a stateless Streamable HTTP endpoint at POST /mcp.
 *
 * Each request gets a fresh server + transport (the recommended stateless
 * pattern), so there is no cross-request session state to leak or collide.
 */
export async function startHttpServer(config: Config): Promise<void> {
  const httpServer = createHttpServer((req, res) => {
    void handle(config, req, res);
  });

  await new Promise<void>((resolve) => {
    httpServer.listen(config.httpPort, resolve);
  });
  // stdout is reserved for the stdio protocol; always log to stderr.
  console.error(`yougile-mcp listening on http://localhost:${config.httpPort}${MCP_PATH}`);
}

async function handle(config: Config, req: IncomingMessage, res: ServerResponse): Promise<void> {
  if (req.url?.split('?')[0] !== MCP_PATH) {
    res.writeHead(404).end('Not found');
    return;
  }
  if (req.method !== 'POST') {
    res
      .writeHead(405, { Allow: 'POST', 'Content-Type': 'application/json' })
      .end(JSON.stringify({ error: 'Only POST is supported on this stateless endpoint.' }));
    return;
  }

  const server: McpServer = createServer(config);
  const transport = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined });

  res.on('close', () => {
    void transport.close();
    void server.close();
  });

  try {
    await server.connect(transport);
    const body: unknown = await readJsonBody(req);
    await transport.handleRequest(req, res, body);
  } catch (err) {
    if (!res.headersSent) {
      res
        .writeHead(500, { 'Content-Type': 'application/json' })
        .end(JSON.stringify({ error: err instanceof Error ? err.message : 'Internal error' }));
    }
  }
}

function readJsonBody(req: IncomingMessage): Promise<unknown> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    req.on('data', (chunk: Buffer) => chunks.push(chunk));
    req.on('end', () => {
      const raw = Buffer.concat(chunks).toString('utf8');
      if (raw.length === 0) {
        resolve(undefined);
        return;
      }
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(new Error('Request body is not valid JSON'));
      }
    });
    req.on('error', reject);
  });
}
