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

export const todoStatusSchema = z.enum(['completed', 'incomplete', 'overdue']);
export const todoSortSchema = z.enum(['createdAt', 'dueDate', 'title']);
export const sortOrderSchema = z.enum(['asc', 'desc']);

export const listTodosQuerySchema = z.object({
  status: todoStatusSchema.optional(),
  sort: todoSortSchema.optional(),
  order: sortOrderSchema.optional(),
});

export type Todo = z.infer<typeof todoSchema>;
export type CreateTodoInput = z.infer<typeof createTodoSchema>;
export type UpdateTodoInput = z.infer<typeof updateTodoSchema>;
export type TodoStatus = z.infer<typeof todoStatusSchema>;
export type SortOrder = z.infer<typeof sortOrderSchema>;
export type ListTodosQuery = z.infer<typeof listTodosQuerySchema>;

export type FieldError = { path: string; message: string };
export type ApiErrorBody = { error: { message: string; details?: FieldError[] } };

export function toFieldErrors(error: z.ZodError): FieldError[] {
  return error.issues.map((issue) => ({ path: issue.path.join('.'), message: issue.message }));
}

/** Today's date as YYYY-MM-DD in UTC, the reference point for "overdue". */
export function todayUtc(now = new Date()): string {
  return now.toISOString().slice(0, 10);
}

export function isOverdue(todo: Todo, today: string): boolean {
  return !todo.isCompleted && todo.dueDate !== null && todo.dueDate < today;
}
