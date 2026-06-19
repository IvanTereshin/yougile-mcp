# Tool, resource & prompt reference

All tools are namespaced `yougile_*` and validate their inputs with Zod.
Most resources follow the same CRUD shape:

- `yougile_<resource>_list` — paginated list (`limit`, `offset` + resource filters)
- `yougile_<resource>_get` — fetch one by `id`
- `yougile_<resource>_create` — create, returns `{ id }`
- `yougile_<resource>_update` — update by `id`; soft-delete with `deleted: true`

## Tools

### Projects

`yougile_projects_list` (filter: `title`), `yougile_projects_get`, `yougile_projects_create`,
`yougile_projects_update`.

### Boards

`yougile_boards_list` (filter: `projectId`), `yougile_boards_get`, `yougile_boards_create`,
`yougile_boards_update`.

### Columns

`yougile_columns_list` (filter: `boardId`), `yougile_columns_get`, `yougile_columns_create`,
`yougile_columns_update`.

### Tasks

`yougile_tasks_list` (filters: `columnId`, `title`, `includeDeleted`), `yougile_tasks_get`,
`yougile_tasks_create`, `yougile_tasks_update` (edit, move via `columnId`, `completed`,
`archived`, `deadline`, soft-delete).

### Users (employees)

`yougile_users_list` (filter: `email`), `yougile_users_get`, `yougile_users_create`
(invite by email), `yougile_users_update` (admin flag / remove).

### Departments

`yougile_departments_list`, `yougile_departments_get`, `yougile_departments_create`,
`yougile_departments_update`.

### Group chats

`yougile_group_chats_list`, `yougile_group_chats_get`, `yougile_group_chats_create`,
`yougile_group_chats_update`.

### String stickers

`yougile_string_stickers_list`, `yougile_string_stickers_get`,
`yougile_string_stickers_create`, `yougile_string_stickers_update`.

### Sprint stickers

`yougile_sprint_stickers_list`, `yougile_sprint_stickers_get`,
`yougile_sprint_stickers_create`, `yougile_sprint_stickers_update`.

### Webhooks

`yougile_webhooks_list`, `yougile_webhooks_get`, `yougile_webhooks_create`,
`yougile_webhooks_update`.

### Task chat

- `yougile_chat_list_messages` — read a task's chat (`chatId` = task id).
- `yougile_chat_send_message` — post a message into a task's chat.

### Company

- `yougile_company_get` — company profile by id.
- `yougile_company_update` — update company (e.g. rename).

## Resources

| URI                         | Description              |
| --------------------------- | ------------------------ |
| `yougile://projects`        | All projects as JSON     |
| `yougile://users`           | All employees as JSON    |
| `yougile://board/{boardId}` | A board with its columns |

## Prompts

| Name                    | Arguments           | Purpose                                         |
| ----------------------- | ------------------- | ----------------------------------------------- |
| `triage_board`          | `boardId`           | Review all tasks and propose a prioritised plan |
| `create_task_from_note` | `note`, `columnId?` | Turn free-form text into structured task(s)     |
| `standup_report`        | `boardId`           | Summarise recent activity into a standup update |
| `find_stale_tasks`      | `boardId`, `days?`  | Surface stuck/forgotten tasks with next steps   |
