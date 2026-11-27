import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { z } from 'zod';
import { createApp } from './app';
import { JsonFileTodoRepository } from './models/file.todo.repository';
import { TodoService } from './services/todo.service';

const backendDir = resolve(import.meta.dirname, '..');

// Optional local overrides from backend/.env (see .env.example). Real environment variables win.
try {
  process.loadEnvFile(resolve(backendDir, '.env'));
} catch (error) {
  if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
}

// Validated once at startup, so a typo like PORT=abc fails fast instead of misbehaving later.
const config = z
  .object({
    PORT: z.coerce.number().int().min(1).max(65535).default(3000),
    DATA_FILE: z.string().min(1).default('data/todos.json'),
  })
  .parse(process.env);

// Composition root: the only place that knows which concrete pieces are used.
const repository = await JsonFileTodoRepository.open(resolve(backendDir, config.DATA_FILE));
const webDir = resolve(backendDir, '../frontend/dist');
const app = createApp({
  service: new TodoService(repository),
  staticDir: existsSync(webDir) ? webDir : undefined,
});

const server = app.listen(config.PORT, () => {
  console.log(`Listening on http://localhost:${config.PORT}`);
});

// On `docker stop`, stop accepting connections; pending writes finish before the process exits.
process.on('SIGTERM', () => server.close());
