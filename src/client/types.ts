/**
 * Domain types for the YouGile REST API v2.
 *
 * Field shapes are derived from live API responses. Types intentionally keep
 * an open index signature where YouGile returns dynamic / sparsely documented
 * fields, so forward-compatible data is never silently dropped.
 */

/** Standard pagination envelope returned by list endpoints. */
export interface Paging {
  count: number;
  limit: number;
  offset: number;
  next: boolean;
}

export interface Paginated<T> {
  paging: Paging;
  content: T[];
}

/** Response shape of create endpoints — YouGile returns the new id. */
export interface CreatedId {
  id: string;
}

export interface Project {
  id: string;
  title: string;
  timestamp?: number;
  /** Map of userId → role ("admin", "worker", ...). */
  users?: Record<string, string>;
  deleted?: string | null;
}

export interface BoardStickers {
  deadline?: boolean;
  assignee?: boolean;
  /** Map of custom-sticker id → enabled. */
  custom?: Record<string, boolean>;
  [key: string]: unknown;
}

export interface Board {
  id: string;
  title: string;
  projectId: string;
  stickers?: BoardStickers;
  deleted?: string | null;
}

export interface Column {
  id: string;
  title: string;
  color?: number;
  boardId: string;
  deleted?: string | null;
}

export interface Task {
  id: string;
  title: string;
  columnId?: string;
  timestamp?: number;
  archived?: boolean;
  completed?: boolean;
  description?: string;
  createdBy?: string;
  /** Human-friendly ids shown in the UI (e.g. "ID-118", "PRI-65"). */
  idTaskCommon?: string;
  idTaskProject?: string;
  type?: string;
  /** Assigned user ids. */
  assigned?: string[];
  deadline?: { deadline: number; startDate?: number; withTime?: boolean } | null;
  /** Subtask ids. */
  subtasks?: string[];
  stickers?: Record<string, string>;
  deleted?: string | null;
  [key: string]: unknown;
}

export interface User {
  id: string;
  email: string;
  realName?: string;
  isAdmin?: boolean;
  status?: string;
  lastActivity?: number;
}

export interface Department {
  id: string;
  title: string;
  parentId?: string | null;
  users?: Record<string, string>;
  deleted?: string | null;
}

export interface GroupChat {
  id: string;
  title: string;
  users?: Record<string, string>;
  deleted?: string | null;
}

export interface ChatMessage {
  id: string;
  text: string;
  fromUserId?: string;
  timestamp?: number;
  [key: string]: unknown;
}

export interface StickerState {
  id: string;
  name: string;
  color?: string;
}

export interface StringSticker {
  id: string;
  name: string;
  icon?: string;
  states?: StickerState[];
  deleted?: string | null;
}

export interface SprintSticker {
  id: string;
  name: string;
  states?: StickerState[];
  deleted?: string | null;
}

export interface Webhook {
  id: string;
  url: string;
  event: string;
  disabled?: boolean;
}

export interface Company {
  id?: string;
  name?: string;
  [key: string]: unknown;
}
