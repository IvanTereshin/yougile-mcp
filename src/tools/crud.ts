import { z, type ZodRawShape } from 'zod';
import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import type { ResourceApi } from '../client/yougile.js';
import { run } from './result.js';

const ID = z.string().min(1).describe('Resource id (UUID).');

export interface CrudDescriptions {
  list: string;
  get: string;
  create: string;
  update: string;
}

export interface RegisterCrudOptions<T, C extends object, U extends object> {
  server: McpServer;
  /** Plural resource segment used in tool names, e.g. "tasks". */
  resource: string;
  api: ResourceApi<T, C, U>;
  /** Zod shape of supported list filters (limit/offset already included). */
  listShape?: ZodRawShape;
  createShape: ZodRawShape;
  updateShape: ZodRawShape;
  describe: CrudDescriptions;
}

export const PAGINATION_SHAPE = {
  limit: z.coerce
    .number()
    .int()
    .min(1)
    .max(1000)
    .optional()
    .describe('Max items to return (default 50).'),
  offset: z.coerce.number().int().min(0).optional().describe('Items to skip for pagination.'),
} satisfies ZodRawShape;

/**
 * Register the standard list/get/create/update tools for a YouGile resource.
 * Keeps the four most common operations consistent across every resource
 * while letting each caller describe its own filter/payload schemas.
 */
export function registerCrudTools<T, C extends object, U extends object>(
  opts: RegisterCrudOptions<T, C, U>,
): void {
  const { server, resource, api } = opts;
  const listShape: ZodRawShape = { ...PAGINATION_SHAPE, ...(opts.listShape ?? {}) };

  server.registerTool(
    `yougile_${resource}_list`,
    { title: `List ${resource}`, description: opts.describe.list, inputSchema: listShape },
    (args) => run(() => api.list(args)),
  );

  server.registerTool(
    `yougile_${resource}_get`,
    { title: `Get ${resource}`, description: opts.describe.get, inputSchema: { id: ID } },
    ({ id }) => run(() => api.get(id)),
  );

  server.registerTool(
    `yougile_${resource}_create`,
    {
      title: `Create ${resource}`,
      description: opts.describe.create,
      inputSchema: opts.createShape,
    },
    (args) => run(() => api.create(args as unknown as C)),
  );

  server.registerTool(
    `yougile_${resource}_update`,
    {
      title: `Update ${resource}`,
      description: opts.describe.update,
      inputSchema: { id: ID, ...opts.updateShape },
    },
    (args) => {
      const { id, ...patch } = args as { id: string } & Record<string, unknown>;
      return run(() => api.update(id, patch as unknown as U));
    },
  );
}
