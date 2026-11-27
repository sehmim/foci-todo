import { join } from 'node:path';
import express, { type Express } from 'express';
import { errorHandler, notFoundHandler } from './middleware/error-handler';
import { todoRoutes } from './routes/todo.routes';
import type { TodoService } from './services/todo.service';

type AppOptions = {
  service: TodoService;
  frontendDir?: string;
};

export function createApp({ service, frontendDir }: AppOptions): Express {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });
  app.use('/api/todos', todoRoutes(service));
  app.use('/api', notFoundHandler);

  if (frontendDir) serveFrontend(app, frontendDir);

  app.use(errorHandler);
  return app;
}

function serveFrontend(app: Express, frontendDir: string) {
  const hashedAssets = express.static(join(frontendDir, 'assets'), {
    immutable: true,
    maxAge: '1y',
    fallthrough: false,
  });

  app.use('/assets', hashedAssets);
  app.use(express.static(frontendDir));
  app.get('/{*clientRoute}', (_req, res) => {
    res.sendFile(join(frontendDir, 'index.html'));
  });
}
