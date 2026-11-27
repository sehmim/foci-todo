// API contract shared by backend (request validation) and frontend (types + form validation).
import { z } from 'zod';

const title = z.string().trim().min(1, 'Title is required').max(200);
const description = z.string().trim().max(2000);
const dueDate = z.iso.date('Due date must be a valid YYYY-MM-DD date');

export const todoSchema = z.object({
  id: z.uuid(),
  title,
  description: description.nullable(),
  dueDate: dueDate.nullable(),
  isCompleted: z.boolean(),
  createdAt: z.iso.datetime(),
});

// Strict: clients cannot set server-owned fields (id, isCompleted, createdAt).
export const createTodoSchema = z.strictObject({
  title,
  description: description.nullish(),
  dueDate: dueDate.nullish(),
});

export const updateTodoSchema = createTodoSchema.partial();

export type Todo = z.infer<typeof todoSchema>;
export type CreateTodoInput = z.infer<typeof createTodoSchema>;
export type UpdateTodoInput = z.infer<typeof updateTodoSchema>;
