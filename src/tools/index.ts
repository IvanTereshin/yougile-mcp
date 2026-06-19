import { z } from 'zod';
import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import type { YougileClient } from '../client/yougile.js';
import { registerCrudTools } from './crud.js';
import { run } from './result.js';

const usersMap = z
  .record(z.string(), z.string())
  .describe('Map of userId → role, e.g. {"<uuid>":"admin"}.');

const stickerStates = z
  .array(z.object({ id: z.string().optional(), name: z.string(), color: z.string().optional() }))
  .describe('Sticker states (options), each with a name and optional color.');

/**
 * Register every YouGile tool on the MCP server: full CRUD for each resource
 * plus task-chat and company operations.
 */
export function registerTools(server: McpServer, client: YougileClient): void {
  // --- Projects -------------------------------------------------------------
  registerCrudTools({
    server,
    resource: 'projects',
    api: client.projects,
    listShape: { title: z.string().optional().describe('Filter by title substring.') },
    createShape: { title: z.string().describe('Project title.'), users: usersMap.optional() },
    updateShape: {
      title: z.string().optional(),
      users: usersMap.optional(),
      deleted: z.boolean().optional().describe('Set true to soft-delete.'),
    },
    describe: {
      list: 'List projects in the company (optionally filtered by title).',
      get: 'Get a single project by id.',
      create: 'Create a new project.',
      update: 'Update a project (rename, change members, or soft-delete).',
    },
  });

  // --- Boards ---------------------------------------------------------------
  registerCrudTools({
    server,
    resource: 'boards',
    api: client.boards,
    listShape: { projectId: z.string().optional().describe('Filter boards by project id.') },
    createShape: {
      title: z.string().describe('Board title.'),
      projectId: z.string().describe('Parent project id.'),
      stickers: z.record(z.string(), z.unknown()).optional(),
    },
    updateShape: {
      title: z.string().optional(),
      projectId: z.string().optional(),
      stickers: z.record(z.string(), z.unknown()).optional(),
      deleted: z.boolean().optional(),
    },
    describe: {
      list: 'List boards (optionally filtered by projectId).',
      get: 'Get a single board by id.',
      create: 'Create a board inside a project.',
      update: 'Update a board (rename, move, toggle stickers, soft-delete).',
    },
  });

  // --- Columns --------------------------------------------------------------
  registerCrudTools({
    server,
    resource: 'columns',
    api: client.columns,
    listShape: { boardId: z.string().optional().describe('Filter columns by board id.') },
    createShape: {
      title: z.string().describe('Column title.'),
      boardId: z.string().describe('Parent board id.'),
      color: z.number().int().optional().describe('Column color index (1–16).'),
    },
    updateShape: {
      title: z.string().optional(),
      boardId: z.string().optional(),
      color: z.number().int().optional(),
      deleted: z.boolean().optional(),
    },
    describe: {
      list: 'List columns (optionally filtered by boardId).',
      get: 'Get a single column by id.',
      create: 'Create a column on a board.',
      update: 'Update a column (rename, recolor, move, soft-delete).',
    },
  });

  // --- Tasks ----------------------------------------------------------------
  const deadline = z
    .object({
      deadline: z.number().describe('Deadline timestamp (ms since epoch).'),
      startDate: z.number().optional(),
      withTime: z.boolean().optional(),
    })
    .describe('Deadline sticker.');

  registerCrudTools({
    server,
    resource: 'tasks',
    api: client.tasks,
    listShape: {
      columnId: z.string().optional().describe('Filter tasks by column id.'),
      title: z.string().optional().describe('Filter by title substring.'),
      includeDeleted: z.boolean().optional(),
    },
    createShape: {
      title: z.string().describe('Task title.'),
      columnId: z.string().optional().describe('Column to place the task in.'),
      description: z.string().optional(),
      assigned: z.array(z.string()).optional().describe('Assigned user ids.'),
      deadline: deadline.optional(),
      stickers: z.record(z.string(), z.string()).optional(),
      completed: z.boolean().optional(),
    },
    updateShape: {
      title: z.string().optional(),
      columnId: z.string().optional().describe('Move task to another column.'),
      description: z.string().optional(),
      assigned: z.array(z.string()).optional(),
      completed: z.boolean().optional().describe('Mark task complete/incomplete.'),
      archived: z.boolean().optional().describe('Archive/unarchive the task.'),
      deadline: deadline.nullable().optional(),
      stickers: z.record(z.string(), z.string()).optional(),
      deleted: z.boolean().optional(),
    },
    describe: {
      list: 'List tasks. Filter by columnId (recommended) and/or title.',
      get: 'Get a single task by id.',
      create: 'Create a task in a column.',
      update: 'Update a task: edit, move (columnId), complete, archive, or soft-delete.',
    },
  });

  // --- Users (employees) ----------------------------------------------------
  registerCrudTools({
    server,
    resource: 'users',
    api: client.users,
    listShape: { email: z.string().optional().describe('Filter by email substring.') },
    createShape: {
      email: z.string().email().describe('Email of the employee to invite.'),
      isAdmin: z.boolean().optional(),
    },
    updateShape: {
      isAdmin: z.boolean().optional(),
      deleted: z.boolean().optional().describe('Set true to remove the employee.'),
    },
    describe: {
      list: 'List company employees (optionally filtered by email).',
      get: 'Get a single employee by id.',
      create: 'Invite a new employee by email.',
      update: 'Update an employee (grant/revoke admin) or remove them.',
    },
  });

  // --- Departments ----------------------------------------------------------
  registerCrudTools({
    server,
    resource: 'departments',
    api: client.departments,
    createShape: {
      title: z.string().describe('Department title.'),
      parentId: z.string().optional().describe('Parent department id.'),
      users: usersMap.optional(),
    },
    updateShape: {
      title: z.string().optional(),
      parentId: z.string().optional(),
      users: usersMap.optional(),
      deleted: z.boolean().optional(),
    },
    describe: {
      list: 'List departments.',
      get: 'Get a single department by id.',
      create: 'Create a department.',
      update: 'Update a department (rename, reparent, members, soft-delete).',
    },
  });

  // --- Group chats ----------------------------------------------------------
  registerCrudTools({
    server,
    resource: 'group_chats',
    api: client.groupChats,
    createShape: { title: z.string().describe('Group chat title.'), users: usersMap.optional() },
    updateShape: {
      title: z.string().optional(),
      users: usersMap.optional(),
      deleted: z.boolean().optional(),
    },
    describe: {
      list: 'List group chats.',
      get: 'Get a single group chat by id.',
      create: 'Create a group chat.',
      update: 'Update a group chat (rename, members, soft-delete).',
    },
  });

  // --- String stickers ------------------------------------------------------
  registerCrudTools({
    server,
    resource: 'string_stickers',
    api: client.stringStickers,
    createShape: {
      name: z.string().describe('Sticker name.'),
      icon: z.string().optional(),
      states: stickerStates.optional(),
    },
    updateShape: {
      name: z.string().optional(),
      icon: z.string().optional(),
      states: stickerStates.optional(),
      deleted: z.boolean().optional(),
    },
    describe: {
      list: 'List custom text stickers (e.g. "Priority", "Status").',
      get: 'Get a single string sticker by id.',
      create: 'Create a custom text sticker with states.',
      update: 'Update a string sticker (rename, edit states, soft-delete).',
    },
  });

  // --- Sprint stickers ------------------------------------------------------
  registerCrudTools({
    server,
    resource: 'sprint_stickers',
    api: client.sprintStickers,
    createShape: {
      name: z.string().describe('Sprint sticker name.'),
      states: stickerStates.optional(),
    },
    updateShape: {
      name: z.string().optional(),
      states: stickerStates.optional(),
      deleted: z.boolean().optional(),
    },
    describe: {
      list: 'List sprint stickers.',
      get: 'Get a single sprint sticker by id.',
      create: 'Create a sprint sticker.',
      update: 'Update a sprint sticker (rename, edit states, soft-delete).',
    },
  });

  // --- Webhooks -------------------------------------------------------------
  registerCrudTools({
    server,
    resource: 'webhooks',
    api: client.webhooks,
    createShape: {
      url: z.string().url().describe('HTTPS endpoint to receive events.'),
      event: z.string().describe('Event subscription, e.g. "task-*" or "task-created".'),
    },
    updateShape: {
      url: z.string().url().optional(),
      event: z.string().optional(),
      deleted: z.boolean().optional().describe('Set true to remove the subscription.'),
    },
    describe: {
      list: 'List webhook subscriptions.',
      get: 'Get a single webhook by id.',
      create: 'Subscribe a webhook to YouGile events.',
      update: 'Update or remove a webhook subscription.',
    },
  });

  // --- Task chat ------------------------------------------------------------
  server.registerTool(
    'yougile_chat_list_messages',
    {
      title: 'List task chat messages',
      description:
        "Read messages from a task's chat. The chat id equals the task id (use the task's id).",
      inputSchema: {
        chatId: z.string().describe('Task id (the chat id equals the task id).'),
        limit: z.coerce.number().int().min(1).max(1000).optional(),
        offset: z.coerce.number().int().min(0).optional(),
      },
    },
    ({ chatId, limit, offset }) =>
      run(() =>
        client.listChatMessages(chatId, {
          ...(limit !== undefined ? { limit } : {}),
          ...(offset !== undefined ? { offset } : {}),
        }),
      ),
  );

  server.registerTool(
    'yougile_chat_send_message',
    {
      title: 'Send task chat message',
      description: "Post a message into a task's chat (chat id = task id).",
      inputSchema: {
        chatId: z.string().describe('Task id (the chat id equals the task id).'),
        text: z.string().min(1).describe('Message text (supports HTML).'),
        label: z.string().optional(),
      },
    },
    ({ chatId, text, label }) => run(() => client.sendChatMessage(chatId, text, label)),
  );

  // --- Company --------------------------------------------------------------
  server.registerTool(
    'yougile_company_get',
    {
      title: 'Get company',
      description:
        'Get company profile/settings by id. The company id is the one the API key belongs to.',
      inputSchema: { companyId: z.string().describe('Company id.') },
    },
    ({ companyId }) => run(() => client.getCompany(companyId)),
  );

  server.registerTool(
    'yougile_company_update',
    {
      title: 'Update company',
      description: 'Update company profile (e.g. rename).',
      inputSchema: {
        companyId: z.string().describe('Company id.'),
        name: z.string().optional().describe('New company name.'),
      },
    },
    ({ companyId, name }) =>
      run(() => client.updateCompany(companyId, name !== undefined ? { name } : {})),
  );
}
