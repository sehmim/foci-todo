import { createApp } from './app';
import { loadConfig } from './config';
import { JsonFileTodoRepository } from './models/file.todo.repository';
import { TodoService } from './services/todo.service';

const config = loadConfig();
const repository = await JsonFileTodoRepository.open(config.dataFile);
const app = createApp({ service: new TodoService(repository), frontendDir: config.frontendDir });

const server = app.listen(config.port, () => {
  console.log(`Listening on http://localhost:${config.port}`);
});

process.on('SIGTERM', () => server.close());
