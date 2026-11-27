import type { CreateTodoInput, ListTodosQuery, Todo, UpdateTodoInput } from '@todo/shared';
import { useEffect, useState } from 'react';
import { todosApi } from '../api/todos.client';

const toMessage = (error: unknown) =>
  error instanceof Error ? error.message : 'Something went wrong';

export function useTodos({ status, sort, order }: ListTodosQuery) {
  const [todos, setTodos] = useState<Todo[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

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
    return () => controller.abort();
  }, [status, sort, order, refreshKey]);

  async function mutateAndRefetch(action: () => Promise<unknown>): Promise<boolean> {
    try {
      await action();
      setRefreshKey((key) => key + 1);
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
    refreshKey,
    create: (input: CreateTodoInput) => mutateAndRefetch(() => todosApi.create(input)),
    update: (id: string, changes: UpdateTodoInput) =>
      mutateAndRefetch(() => todosApi.update(id, changes)),
    setCompleted: (id: string, isCompleted: boolean) =>
      mutateAndRefetch(() => todosApi.setCompleted(id, isCompleted)),
    remove: (id: string) => mutateAndRefetch(() => todosApi.remove(id)),
  };
}

export function useTodo(id: string, refreshKey: number) {
  const [todo, setTodo] = useState<Todo | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    todosApi
      .get(id, controller.signal)
      .then((data) => {
        setTodo(data);
        setError(null);
      })
      .catch((err: unknown) => {
        if (!controller.signal.aborted) setError(toMessage(err));
      });
    return () => controller.abort();
  }, [id, refreshKey]);

  return { todo, error };
}
