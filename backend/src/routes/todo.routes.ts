import { Router } from 'express';
import { createTodoController } from '../controllers/todo.controller';
import type { TodoService } from '../services/todo.service';

export function todoRoutes(service: TodoService): Router {
  const todos = createTodoController(service);
  return Router()
    .get('/', todos.list)
    .post('/', todos.create)
    .get('/:id', todos.get)
    .patch('/:id', todos.update)
    .post('/:id/complete', todos.complete)
    .post('/:id/incomplete', todos.incomplete)
    .delete('/:id', todos.remove);
}
