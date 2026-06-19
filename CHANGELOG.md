# Changelog

All notable changes to this project are documented here. The format is based on
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and this project adheres to
[Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added

- Initial release of `yougile-mcp`.
- Typed YouGile API v2 client with timeout, retry + backoff and `Retry-After` handling.
- 44 MCP tools: full CRUD for projects, boards, columns, tasks, users, departments,
  group chats, string/sprint stickers and webhooks, plus task-chat and company tools.
- MCP resources: `yougile://projects`, `yougile://users`, `yougile://board/{boardId}`.
- MCP prompts: `triage_board`, `create_task_from_note`, `standup_report`, `find_stale_tasks`.
- stdio and stateless Streamable HTTP transports.
- Unit + integration tests (Vitest) and GitHub Actions CI (Node 18/20/22).
