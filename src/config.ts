import { z } from 'zod';

/**
 * Runtime configuration, sourced from environment variables and validated
 * with Zod so misconfiguration fails fast with a readable message.
 */
export const ConfigSchema = z.object({
  apiKey: z.string().min(1, 'YOUGILE_API_KEY is required'),
  baseUrl: z.string().url().default('https://yougile.com/api-v2'),
  timeoutMs: z.coerce.number().int().positive().default(30_000),
  maxRetries: z.coerce.number().int().min(0).max(10).default(3),
  transport: z.enum(['stdio', 'http']).default('stdio'),
  httpPort: z.coerce.number().int().positive().default(3000),
});

export type Config = z.infer<typeof ConfigSchema>;

/**
 * Build the config from `process.env`. Throws a friendly error (not a raw Zod
 * dump) when the API key is missing or a value is malformed.
 */
export function loadConfig(env: NodeJS.ProcessEnv = process.env): Config {
  const parsed = ConfigSchema.safeParse({
    apiKey: env.YOUGILE_API_KEY,
    baseUrl: env.YOUGILE_BASE_URL,
    timeoutMs: env.YOUGILE_TIMEOUT_MS,
    maxRetries: env.YOUGILE_MAX_RETRIES,
    transport: env.YOUGILE_MCP_TRANSPORT,
    httpPort: env.YOUGILE_MCP_HTTP_PORT,
  });

  if (!parsed.success) {
    const issues = parsed.error.issues
      .map((i) => `  - ${i.path.join('.') || '(root)'}: ${i.message}`)
      .join('\n');
    throw new Error(
      `Invalid yougile-mcp configuration:\n${issues}\n\n` +
        'Set YOUGILE_API_KEY (create one in YouGile → Settings → API). ' +
        'See .env.example for all options.',
    );
  }

  return parsed.data;
}
