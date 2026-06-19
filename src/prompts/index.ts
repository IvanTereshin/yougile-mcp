import { z } from 'zod';
import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import type { GetPromptResult } from '@modelcontextprotocol/sdk/types.js';

/** Build a single user-message prompt result. */
function userPrompt(text: string): GetPromptResult {
  return { messages: [{ role: 'user', content: { type: 'text', text } }] };
}

/**
 * Register reusable MCP prompts — ready-made workflows that encode good
 * practice for driving the YouGile tools. These turn the server from a raw API
 * wrapper into an opinionated assistant.
 */
export function registerPrompts(server: McpServer): void {
  server.registerPrompt(
    'triage_board',
    {
      title: 'Triage a board',
      description: 'Review every task on a board and propose a prioritised action plan.',
      argsSchema: { boardId: z.string().describe('Board id to triage.') },
    },
    ({ boardId }) =>
      userPrompt(
        [
          `Triage the YouGile board "${boardId}".`,
          '',
          'Steps:',
          `1. Read the board context from resource yougile://board/${boardId} (or call yougile_columns_list with boardId="${boardId}").`,
          '2. For each column, call yougile_tasks_list with that columnId to gather tasks.',
          '3. Identify: blocked work, missing deadlines, unassigned tasks, and duplicates.',
          '4. Produce a prioritised action plan (High/Medium/Low) with one-line reasoning per task.',
          '5. Do NOT modify anything unless I explicitly confirm.',
        ].join('\n'),
      ),
  );

  server.registerPrompt(
    'create_task_from_note',
    {
      title: 'Create task(s) from a note',
      description: 'Turn a free-form note into one or more well-structured YouGile tasks.',
      argsSchema: {
        note: z.string().describe('Free-form text to convert into tasks.'),
        columnId: z.string().optional().describe('Target column id (ask if omitted).'),
      },
    },
    ({ note, columnId }) =>
      userPrompt(
        [
          'Convert the following note into well-structured YouGile task(s).',
          '',
          `Note:\n"""\n${note}\n"""`,
          '',
          'Instructions:',
          '- Extract a concise, action-oriented title for each distinct task.',
          '- Put supporting detail into the task description.',
          '- Suggest assignees/deadlines only if the note implies them.',
          columnId
            ? `- Create the task(s) in column "${columnId}" using yougile_tasks_create.`
            : '- Ask me which column to use (call yougile_projects_list / yougile_boards_list / yougile_columns_list to help me choose) before creating anything.',
          '- Summarise what you created (with task ids) when done.',
        ].join('\n'),
      ),
  );

  server.registerPrompt(
    'standup_report',
    {
      title: 'Daily standup report',
      description: 'Summarise recent activity on a board into a standup update.',
      argsSchema: { boardId: z.string().describe('Board id to report on.') },
    },
    ({ boardId }) =>
      userPrompt(
        [
          `Generate a daily standup report for YouGile board "${boardId}".`,
          '',
          `1. Gather columns (yougile_columns_list, boardId="${boardId}") and their tasks (yougile_tasks_list).`,
          '2. Group into: ✅ Done/Completed, 🚧 In progress, 🆕 New, ⛔ Blocked/overdue.',
          '3. Keep it concise — bullet points, grouped by assignee where possible.',
          '4. End with a short list of risks or items needing a decision.',
        ].join('\n'),
      ),
  );

  server.registerPrompt(
    'find_stale_tasks',
    {
      title: 'Find stale tasks',
      description: 'Surface tasks that look stuck or forgotten and suggest next steps.',
      argsSchema: {
        boardId: z.string().describe('Board id to scan.'),
        days: z.string().optional().describe('Staleness threshold in days (default 14).'),
      },
    },
    ({ boardId, days }) =>
      userPrompt(
        [
          `Find stale tasks on YouGile board "${boardId}" (threshold: ${days ?? '14'} days).`,
          '',
          `1. List columns (boardId="${boardId}") and their non-completed, non-archived tasks.`,
          '2. Flag tasks whose last activity/timestamp is older than the threshold, or that are unassigned, or past deadline.',
          '3. For each flagged task, propose a concrete next step (reassign, set deadline, close, or split).',
          '4. Present as a table: task, age, problem, suggested action. Do not change anything without confirmation.',
        ].join('\n'),
      ),
  );
}
