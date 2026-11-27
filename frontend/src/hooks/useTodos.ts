import type { CreateTodoInput, ListTodosQuery, Todo, UpdateTodoInput } from '@todo/shared';
import { useEffect, useState } from 'react';
import { todosApi } from '../api/todos.client';

const toMessage = (error: unknown) =>
  error instanceof Error ? error.message : 'Something went wrong';

/**
 * Loads the (filtered, sorted) list and exposes mutations. Every successful mutation
 * refetches, so the UI always shows what the server has.
 * ponytail: refetch over cache; move to TanStack Query if caching or optimistic updates matter.
 */
export function useTodos({ status, sort, order }: ListTodosQuery) {
  const [todos, setTodos] = useState<Todo[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    todosApi
      .list({ status, sort, order }, controller.signal)
      .then((data) => {
        setTodos(data);
        setError(null);
      })
      .catch((err: unknown) => {
        if (!controller.signal.aborted) setError(toMessage(err));
      })
      .finally(() => setIsLoading(false));
    return () => controller.abort(); // drop stale responses when filters change quickly
  }, [status, sort, order, version]);

  /** Resolves to true on success so callers can reset forms or close panels. */
  async function mutate(action: () => Promise<unknown>): Promise<boolean> {
    try {
      await action();
      setVersion((v) => v + 1);
      return true;
    } catch (err) {
      setError(toMessage(err));
      return false;
    }
  }

  return {
    todos,
    isLoading,
    error,
    version,
    create: (input: CreateTodoInput) => mutate(() => todosApi.create(input)),
    update: (id: string, changes: UpdateTodoInput) => mutate(() => todosApi.update(id, changes)),
    setCompleted: (id: string, isCompleted: boolean) =>
      mutate(() => todosApi.setCompleted(id, isCompleted)),
    remove: (id: string) => mutate(() => todosApi.remove(id)),
  };
}

/** Loads one todo by id; `version` changes whenever the list changed, triggering a refetch. */
export function useTodo(id: string, version: number) {
  const [todo, setTodo] = useState<Todo | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    todosApi.get(id, controller.signal).then(
      (data) => {
        setTodo(data);
        setError(null);
      },
      (err: unknown) => {
        if (!controller.signal.aborted) setError(toMessage(err));
      },
    );
    return () => controller.abort();
  }, [id, version]);

  return { todo, error };
}
