import { z } from 'zod';

export const blankToNull = (value: string) => value.trim() || null;

const title = z.string().trim().min(1, 'Title is required').max(200);
const description = z.string().trim().max(2000).transform(blankToNull);
const dueDate = z.iso.date('Due date must be a valid YYYY-MM-DD date');

export const todoSchema = z.object({
  id: z.uuid(),
  title,
  description: description.nullable(),
  dueDate: dueDate.nullable(),
  isCompleted: z.boolean(),
  createdAt: z.iso.datetime(),
});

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
export type TodoSort = z.infer<typeof todoSortSchema>;
export type SortOrder = z.infer<typeof sortOrderSchema>;
export type ListTodosQuery = z.infer<typeof listTodosQuerySchema>;

export type FieldError = { path: string; message: string };
export type ApiErrorBody = { error: { message: string; details?: FieldError[] } };

export function toFieldErrors(error: z.ZodError): FieldError[] {
  return error.issues.map((issue) => ({ path: issue.path.join('.'), message: issue.message }));
}

export function todayUtc(now = new Date()): string {
  return now.toISOString().slice(0, 10);
}

export function isOverdue(todo: Todo, today: string): boolean {
  return !todo.isCompleted && todo.dueDate !== null && todo.dueDate < today;
}
