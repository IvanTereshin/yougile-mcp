# План развития — yougile-mcp

Актуализировано: 2026-08-10.

## 1. Роль проекта в портфолио

`yougile-mcp` — MCP-сервер, который даёт AI-клиенту управляемый доступ к задачам,
доскам, сотрудникам и другим объектам YouGile.

**Покупатель:** команда 5–100 человек, которая ведёт работу в YouGile и хочет
автоматизировать отчёты и типовые операции через AI без передачи API-ключа в
каждый prompt или локальный скрипт.

**Рабочая задача:** безопасно читать рабочий контекст и выполнять разрешённые
действия через стандартизированные MCP tools.

**Коммерческий результат:** меньше ручного сбора статусов и массовых правок,
быстрее подготовка планёрок, ниже риск ошибочного изменения доски AI-агентом.

Целевые метрики:

- время подготовки daily/project status;
- доля сценариев, выполненных без ручного обхода досок;
- число отклонённых опасных действий;
- ошибки/timeout/rate-limit на 100 tool calls;
- время настройки нового MCP-клиента.

## 2. Что уже реализовано

Сохраняем как сильное основание:

- опубликованный npm-пакет `yougile-mcp@0.1.0`;
- 45 tools для основных объектов YouGile;
- MCP resources и prompts;
- stdio и stateless Streamable HTTP transports;
- typed YouGile client, retry/timeout и конфигурация через env;
- сборка, lint, tests и CI;
- README на русском и английском, MIT license.

Пункт «опубликовать npm package» больше не является roadmap. Следующий этап —
не увеличение числа tools, а безопасная эксплуатация существующих возможностей.

## 3. Критический риск HTTP-режима

Текущий HTTP transport запускает listener по одному `port` без явного bind на
localhost, проверки `Origin`/`Host`, входной аутентификации и ограничения размера
request body. При удалённом или ошибочно опубликованном порте MCP-клиент получает
доступ не только к чтению, но и к create/update/soft-delete операциям с правами
YouGile API key.

До появления публичного HTTP deployment сервер должен быть безопасен по умолчанию
и закрыт для случайных подключений из сети.

## 4. P0 — безопасный transport и контролируемые tools

### Безопасное поведение по умолчанию

- Bind HTTP только на `127.0.0.1`; внешний host требует явной настройки.
- Проверять разрешённые `Host` и `Origin`; неизвестные значения отклонять до MCP handler.
- При удалённом bind требовать authentication. Token передавать только через
  защищённый server-side config, не query string.
- Ограничить body size, методы и content types; возвращать безопасные `4xx`.
- Добавить connection/request timeout и bounded concurrency.
- Не включать stack trace, YouGile token и полный provider response в MCP error.

### Управление возможностями

- Ввести режимы `read-only`, `standard` и `admin`.
- Добавить allowlist toolsets: например `tasks:read`, `tasks:write`,
  `structure:write`, `users:admin`, `webhooks:admin`.
- Soft-delete, массовое изменение, управление сотрудниками и webhooks не должны
  быть доступны в read-only/standard без явного разрешения.
- Для опасных tools добавить dry-run/preview и confirmation boundary на стороне
  клиента или отдельного approval token.
- В metadata каждого tool указать side effect и требуемый scope.

### Сценарий P0

1. Пользователь запускает локальный сервер в read-only режиме.
2. AI получает `project status` через разрешённые list/get tools.
3. Попытка update/delete отклоняется понятной ошибкой permission denied.
4. После явного включения `tasks:write` AI показывает preview и меняет одну задачу.
5. В audit log остаются tool, scope, target ID, result и correlation ID без секретов.

### Автоматические проверки

- listener по умолчанию доступен на localhost и недоступен на внешнем interface;
- неизвестный `Origin`/`Host`, неверный auth и слишком большой body;
- write/soft-delete в read-only режиме;
- безопасная обработка malformed JSON/MCP request;
- stdio и HTTP smoke tests в CI;
- token и provider body не попадают в error/log snapshot;
- graceful shutdown и отмена зависшего provider request.

### Критерии приёмки P0

- чистый `npx yougile-mcp` не открывает write-capable endpoint во внешнюю сеть;
- удалённый HTTP не стартует без auth и allowlist;
- read-only технически запрещает mutation tools;
- оба transport проходят одинаковый contract suite;
- документация приводит от установки к первому безопасному вызову без скрытых шагов.

## 5. P1 — доказуемое покрытие YouGile

- Capability matrix: endpoint → tool/resource/prompt → permission → test → статус.
- Contract test mode для отдельного synthetic workspace без клиентских данных.
- Проверить pagination, retry/backoff, rate limit, timeout, partial failure и cancellation.
- Версионировать tool schemas и описывать breaking changes.
- Добавить безопасные готовые сценарии: daily summary, overdue triage, sprint setup,
  project status и single-task update preview.
- Health/readiness, structured logs, latency/error metrics и documented limits.

## 6. P2 — дистрибуция и эксплуатация

- Release workflow для npm с provenance, changelog и подписанным тегом.
- Docker image только после P0 hardening; по умолчанию оставлять localhost bind.
- Compatibility matrix для Claude Desktop, Codex и других MCP-клиентов.
- Deployment guide для reverse proxy с TLS, auth, rate limit и network boundary.
- Политика deprecation и support window для tool schemas.

## 7. Документация без маркетингового слопа

- Главный объект README — capability/permission table, а не AI-иллюстрация.
- Первый экран: что сервер делает, для кого, install, безопасный первый call.
- Показать схему `MCP client → transport/auth → tool policy → YouGile API`.
- Чётко разделить локальный stdio, локальный HTTP и удалённый HTTP.
- Добавить troubleshooting реальных ошибок auth, rate limit, scope и timeout.
- Не обещать «полный безопасный доступ», пока capability matrix и policy tests не готовы.

## 8. GitHub и доказательства

- Выпустить Release для уже опубликованной npm-версии и вести changelog.
- Добавить `SECURITY.md` и инструкции приватного disclosure.
- Настроить Homepage на документацию; topics оставить техническими и предметными.
- В README добавить короткий terminal GIF первого read-only вызова.
- Публиковать coverage/capability snapshot из CI, а не вручную заявленное число.

## 9. Референсы

- [GitHub MCP Server](https://github.com/github/github-mcp-server) — toolsets,
  read-only режим и масштабирование большого набора tools. Перенять policy patterns,
  не GitHub-специфичную модель данных.
- [Harness MCP Server](https://github.com/harness/mcp-server) — transport,
  конфигурация и эксплуатационные границы enterprise MCP.
- [Model Context Protocol servers](https://github.com/modelcontextprotocol/servers)
  — минимальные примеры и совместимость SDK. Не считать demo-серверы эталоном
  production security.
- [OpenSSF Scorecard](https://github.com/ossf/scorecard) — checklist supply-chain
  практик для npm/release workflow.

## 10. Порядок реализации

1. Security tests, которые фиксируют небезопасные HTTP defaults.
2. Localhost bind, Host/Origin/body/auth guards.
3. Read-only/toolset policy и audit schema.
4. Общий transport contract suite и capability matrix.
5. Release workflow, docs, SECURITY.md и versioned Release.
