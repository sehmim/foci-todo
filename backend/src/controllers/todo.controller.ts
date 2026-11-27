import {
  createTodoSchema,
  listTodosQuerySchema,
  toFieldErrors,
  updateTodoSchema,
} from '@todo/shared';
import type { Request, Response } from 'express';
import type { z } from 'zod';
import { ValidationError } from '../errors';
import type { TodoService } from '../services/todo.service';

type IdRequest = Request<{ id: string }>;

/** HTTP only: validate input, call the service, choose the status code. */
export function createTodoController(service: TodoService) {
  return {
    async list(req: Request, res: Response) {
      res.json(await service.list(parse(listTodosQuerySchema, req.query)));
    },

    async get(req: IdRequest, res: Response) {
      res.json(await service.get(req.params.id));
    },

    async create(req: Request, res: Response) {
      const todo = await service.create(parse(createTodoSchema, req.body));
      res.status(201).location(`${req.baseUrl}/${todo.id}`).json(todo);
    },

    async update(req: IdRequest, res: Response) {
      res.json(await service.update(req.params.id, parse(updateTodoSchema, req.body)));
    },

    async complete(req: IdRequest, res: Response) {
      res.json(await service.setCompleted(req.params.id, true));
    },

    async incomplete(req: IdRequest, res: Response) {
      res.json(await service.setCompleted(req.params.id, false));
    },

    async remove(req: IdRequest, res: Response) {
      await service.remove(req.params.id);
      res.status(204).end();
    },
  };
}

function parse<T>(schema: z.ZodType<T>, input: unknown): T {
  const result = schema.safeParse(input);
  if (!result.success) throw new ValidationError(toFieldErrors(result.error));
  return result.data;
}
