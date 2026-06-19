import { HttpClient, type HttpClientOptions, type QueryValue } from './http.js';
import type {
  Board,
  ChatMessage,
  Column,
  Company,
  CreatedId,
  Department,
  GroupChat,
  Paginated,
  Project,
  SprintSticker,
  StringSticker,
  Task,
  User,
  Webhook,
} from './types.js';

export type ListParams = Record<string, QueryValue> & {
  limit?: number;
  offset?: number;
};

/**
 * Generic CRUD surface for a YouGile resource collection.
 *
 * YouGile v2 is uniform: `GET /x` lists (paginated), `GET /x/{id}` reads,
 * `POST /x` creates (returns `{ id }`), `PUT /x/{id}` updates. Soft-deletion is
 * modelled by `update(id, { deleted: true })`, matching the API's `deleted`
 * field rather than a non-existent DELETE verb.
 */
export class ResourceApi<T, TCreate extends object, TUpdate extends object> {
  constructor(
    private readonly http: HttpClient,
    private readonly path: string,
  ) {}

  list(params?: ListParams): Promise<Paginated<T>> {
    return this.http.request<Paginated<T>>('GET', this.path, { query: params ?? {} });
  }

  get(id: string): Promise<T> {
    return this.http.request<T>('GET', `${this.path}/${encodeURIComponent(id)}`);
  }

  create(body: TCreate): Promise<CreatedId> {
    return this.http.request<CreatedId>('POST', this.path, { body });
  }

  update(id: string, body: TUpdate): Promise<CreatedId> {
    return this.http.request<CreatedId>('PUT', `${this.path}/${encodeURIComponent(id)}`, { body });
  }
}

/**
 * Typed client for the YouGile REST API v2, organised into resource
 * namespaces (`client.tasks.list(...)`, `client.boards.create(...)`, ...).
 */
export class YougileClient {
  readonly http: HttpClient;

  readonly projects: ResourceApi<Project, ProjectCreate, ProjectUpdate>;
  readonly boards: ResourceApi<Board, BoardCreate, BoardUpdate>;
  readonly columns: ResourceApi<Column, ColumnCreate, ColumnUpdate>;
  readonly tasks: ResourceApi<Task, TaskCreate, TaskUpdate>;
  readonly users: ResourceApi<User, UserCreate, UserUpdate>;
  readonly departments: ResourceApi<Department, DepartmentCreate, DepartmentUpdate>;
  readonly groupChats: ResourceApi<GroupChat, GroupChatCreate, GroupChatUpdate>;
  readonly stringStickers: ResourceApi<StringSticker, StickerCreate, StickerUpdate>;
  readonly sprintStickers: ResourceApi<SprintSticker, StickerCreate, StickerUpdate>;
  readonly webhooks: ResourceApi<Webhook, WebhookCreate, WebhookUpdate>;

  constructor(options: HttpClientOptions) {
    this.http = new HttpClient(options);
    this.projects = new ResourceApi(this.http, '/projects');
    this.boards = new ResourceApi(this.http, '/boards');
    this.columns = new ResourceApi(this.http, '/columns');
    this.tasks = new ResourceApi(this.http, '/tasks');
    this.users = new ResourceApi(this.http, '/users');
    this.departments = new ResourceApi(this.http, '/departments');
    this.groupChats = new ResourceApi(this.http, '/group-chats');
    this.stringStickers = new ResourceApi(this.http, '/string-stickers');
    this.sprintStickers = new ResourceApi(this.http, '/sprint-stickers');
    this.webhooks = new ResourceApi(this.http, '/webhooks');
  }

  /** Messages of a task's chat. In YouGile the chat id equals the task id. */
  listChatMessages(chatId: string, params?: ListParams): Promise<Paginated<ChatMessage>> {
    return this.http.request<Paginated<ChatMessage>>(
      'GET',
      `/chats/${encodeURIComponent(chatId)}/messages`,
      { query: params ?? {} },
    );
  }

  /** Post a message into a task's chat. */
  sendChatMessage(chatId: string, text: string, label?: string): Promise<CreatedId> {
    return this.http.request<CreatedId>('POST', `/chats/${encodeURIComponent(chatId)}/messages`, {
      body: { text, ...(label !== undefined ? { label } : {}) },
    });
  }

  /** Company profile / settings. */
  getCompany(companyId: string): Promise<Company> {
    return this.http.request<Company>('GET', `/companies/${encodeURIComponent(companyId)}`);
  }

  updateCompany(companyId: string, body: { name?: string }): Promise<CreatedId> {
    return this.http.request<CreatedId>('PUT', `/companies/${encodeURIComponent(companyId)}`, {
      body,
    });
  }
}

// --- Create / update payload types ------------------------------------------

export interface ProjectCreate {
  title: string;
  users?: Record<string, string>;
}
export interface ProjectUpdate {
  title?: string;
  users?: Record<string, string>;
  deleted?: boolean;
}

export interface BoardCreate {
  title: string;
  projectId: string;
  stickers?: Record<string, unknown>;
}
export interface BoardUpdate {
  title?: string;
  projectId?: string;
  stickers?: Record<string, unknown>;
  deleted?: boolean;
}

export interface ColumnCreate {
  title: string;
  boardId: string;
  color?: number;
}
export interface ColumnUpdate {
  title?: string;
  boardId?: string;
  color?: number;
  deleted?: boolean;
}

export interface TaskCreate {
  title: string;
  columnId?: string;
  description?: string;
  archived?: boolean;
  completed?: boolean;
  assigned?: string[];
  deadline?: { deadline: number; startDate?: number; withTime?: boolean };
  stickers?: Record<string, string>;
}
export interface TaskUpdate {
  title?: string;
  columnId?: string;
  description?: string;
  archived?: boolean;
  completed?: boolean;
  assigned?: string[];
  deadline?: { deadline: number; startDate?: number; withTime?: boolean } | null;
  stickers?: Record<string, string>;
  deleted?: boolean;
}

export interface UserCreate {
  email: string;
  isAdmin?: boolean;
}
export interface UserUpdate {
  isAdmin?: boolean;
  deleted?: boolean;
}

export interface DepartmentCreate {
  title: string;
  parentId?: string;
  users?: Record<string, string>;
}
export interface DepartmentUpdate {
  title?: string;
  parentId?: string;
  users?: Record<string, string>;
  deleted?: boolean;
}

export interface GroupChatCreate {
  title: string;
  users?: Record<string, string>;
}
export interface GroupChatUpdate {
  title?: string;
  users?: Record<string, string>;
  deleted?: boolean;
}

export interface StickerCreate {
  name: string;
  icon?: string;
  states?: { name: string; color?: string }[];
}
export interface StickerUpdate {
  name?: string;
  icon?: string;
  states?: { id?: string; name: string; color?: string }[];
  deleted?: boolean;
}

export interface WebhookCreate {
  url: string;
  event: string;
}
export interface WebhookUpdate {
  url?: string;
  event?: string;
  deleted?: boolean;
}
