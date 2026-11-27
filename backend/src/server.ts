import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { createApp } from './app';
import { JsonFileTodoRepository } from './models/file.todo.repository';
import { TodoService } from './services/todo.service';

// Composition root: the only place that knows which concrete pieces are used.
const port = Number(process.env.PORT ?? 3000);
const dataFile = process.env.DATA_FILE ?? resolve(import.meta.dirname, '../data/todos.json');
const webDir = resolve(import.meta.dirname, '../../frontend/dist');

const repository = await JsonFileTodoRepository.open(dataFile);
const app = createApp({
  service: new TodoService(repository),
  staticDir: existsSync(webDir) ? webDir : undefined,
});

const server = app.listen(port, () => {
  console.log(`Listening on http://localhost:${port}`);
});

// On `docker stop`, stop accepting connections; pending writes finish before the process exits.
process.on('SIGTERM', () => server.close());
