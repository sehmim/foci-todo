import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { z } from 'zod';
import { isFileNotFound } from './utils/files';

const backendDir = resolve(import.meta.dirname, '..');

const envSchema = z.object({
  PORT: z.coerce.number().int().min(1).max(65535).default(3000),
  DATA_FILE: z.string().min(1).default('data/todos.json'),
});

export function loadConfig() {
  loadOptionalEnvFile(resolve(backendDir, '.env'));
  const env = envSchema.parse(process.env);
  const frontendDir = resolve(backendDir, '../frontend/dist');

  return {
    port: env.PORT,
    dataFile: resolve(backendDir, env.DATA_FILE),
    frontendDir: existsSync(frontendDir) ? frontendDir : undefined,
  };
}

function loadOptionalEnvFile(path: string) {
  try {
    process.loadEnvFile(path);
  } catch (error) {
    if (!isFileNotFound(error)) throw error;
  }
}
