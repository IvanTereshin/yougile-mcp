import { ResourceTemplate } from '@modelcontextprotocol/sdk/server/mcp.js';
import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import type { YougileClient } from '../client/yougile.js';

const JSON_MIME = 'application/json';

/**
 * Register read-only MCP resources. Resources let an AI client pull YouGile
 * context into a conversation without an explicit tool call — a capability the
 * existing tools-only YouGile MCP servers lack.
 */
export function registerResources(server: McpServer, client: YougileClient): void {
  server.registerResource(
    'projects',
    'yougile://projects',
    {
      title: 'YouGile projects',
      description: 'All projects in the company as JSON.',
      mimeType: JSON_MIME,
    },
    async (uri) => {
      const projects = await client.projects.list({ limit: 1000 });
      return {
        contents: [
          { uri: uri.href, mimeType: JSON_MIME, text: JSON.stringify(projects.content, null, 2) },
        ],
      };
    },
  );

  server.registerResource(
    'users',
    'yougile://users',
    {
      title: 'YouGile employees',
      description: 'All company employees as JSON.',
      mimeType: JSON_MIME,
    },
    async (uri) => {
      const users = await client.users.list({ limit: 1000 });
      return {
        contents: [
          { uri: uri.href, mimeType: JSON_MIME, text: JSON.stringify(users.content, null, 2) },
        ],
      };
    },
  );

  server.registerResource(
    'board',
    new ResourceTemplate('yougile://board/{boardId}', { list: undefined }),
    {
      title: 'YouGile board',
      description: 'A board together with its columns, as JSON. URI: yougile://board/{boardId}',
      mimeType: JSON_MIME,
    },
    async (uri, variables) => {
      const boardId = String(variables.boardId);
      const [board, columns] = await Promise.all([
        client.boards.get(boardId),
        client.columns.list({ boardId, limit: 1000 }),
      ]);
      const payload = { board, columns: columns.content };
      return {
        contents: [{ uri: uri.href, mimeType: JSON_MIME, text: JSON.stringify(payload, null, 2) }],
      };
    },
  );
}
