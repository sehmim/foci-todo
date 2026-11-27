import express from 'express';
import { errorHandler, notFoundHandler } from './middleware/error-handler';
import { todoRoutes } from './routes/todo.routes';
import type { TodoService } from './services/todo.service';

type AppOptions = {
  service: TodoService;
  /** Built frontend to serve alongside the API (production). */
  staticDir?: string;
};

/** Builds the app without listening, so tests can drive it in-process. */
export function createApp({ service, staticDir }: AppOptions) {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json());

  app.use('/api/todos', todoRoutes(service));
  app.use('/api', notFoundHandler);
  if (staticDir) app.use(express.static(staticDir));

  app.use(errorHandler);
  return app;
}
