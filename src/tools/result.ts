import type { CallToolResult } from '@modelcontextprotocol/sdk/types.js';
import { YougileApiError } from '../client/errors.js';

/** Wrap any JSON-serialisable value as a successful tool result. */
export function jsonResult(data: unknown): CallToolResult {
  return {
    content: [{ type: 'text', text: JSON.stringify(data, null, 2) }],
  };
}

/** Render an error as a (non-throwing) tool result so the model can react. */
export function errorResult(err: unknown): CallToolResult {
  let message: string;
  if (err instanceof YougileApiError) {
    message = err.message;
  } else if (err instanceof Error) {
    message = err.message;
  } else {
    message = String(err);
  }
  return {
    content: [{ type: 'text', text: `Error: ${message}` }],
    isError: true,
  };
}

/** Run a tool body, converting success/failure into a CallToolResult. */
export async function run(fn: () => Promise<unknown>): Promise<CallToolResult> {
  try {
    return jsonResult(await fn());
  } catch (err) {
    return errorResult(err);
  }
}
