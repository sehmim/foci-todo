import type {
  ApiErrorBody,
  CreateTodoInput,
  ListTodosQuery,
  Todo,
  UpdateTodoInput,
} from '@todo/shared';
import { toSearchParams } from '../utils/filters';

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(`/api/todos${path}`, init);
  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as ApiErrorBody | null;
    throw new Error(body?.error.message ?? res.statusText);
  }
  return (res.status === 204 ? undefined : await res.json()) as T;
}

const sendJson = (method: string, body: unknown): RequestInit => ({
  method,
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(body),
});

export const todosApi = {
  list: (query: ListTodosQuery, signal?: AbortSignal) =>
    request<Todo[]>(`?${toSearchParams(query)}`, { signal }),
  get: (id: string, signal?: AbortSignal) => request<Todo>(`/${id}`, { signal }),
  create: (input: CreateTodoInput) => request<Todo>('', sendJson('POST', input)),
  update: (id: string, changes: UpdateTodoInput) =>
    request<Todo>(`/${id}`, sendJson('PATCH', changes)),
  setCompleted: (id: string, isCompleted: boolean) =>
    request<Todo>(`/${id}/${isCompleted ? 'complete' : 'incomplete'}`, { method: 'POST' }),
  remove: (id: string) => request<void>(`/${id}`, { method: 'DELETE' }),
};
