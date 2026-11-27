import type { UpdateTodoInput } from '@todo/shared';
import { Outlet, useMatch, useSearchParams } from 'react-router';
import { ErrorMessage } from '../components/ErrorMessage';
import { Filters } from '../components/Filters';
import { TodoForm } from '../components/TodoForm';
import { TodoList } from '../components/TodoList';
import { useBackToList } from '../hooks/useBackToList';
import { useTodos } from '../hooks/useTodos';
import { readFiltersFromUrl, toSearchParams } from '../utils/filters';

export type TodosOutletContext = {
  refreshKey: number;
  update: (id: string, changes: UpdateTodoInput) => Promise<boolean>;
};

export function TodosPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const filters = readFiltersFromUrl(searchParams);
  const { todos, isLoading, error, refreshKey, create, update, setCompleted, remove } =
    useTodos(filters);
  const openTodoId = useMatch('/todos/:id')?.params.id;
  const backToList = useBackToList();

  async function handleRemove(id: string) {
    const removed = await remove(id);
    if (removed && id === openTodoId) backToList();
  }

  return (
    <main className="mx-auto my-8 grid max-w-2xl gap-6 px-4">
      <h1 className="text-3xl font-bold">Todos</h1>
      <ErrorMessage message={error} />

      <TodoForm ariaLabel="New todo" submitLabel="Add" onSubmit={create} />
      <Filters
        query={filters}
        onChange={(next) => setSearchParams(toSearchParams(next), { replace: true })}
      />

      {isLoading ? (
        <p>Loading…</p>
      ) : (
        <TodoList todos={todos} onToggle={setCompleted} onRemove={handleRemove} />
      )}

      <Outlet context={{ refreshKey, update } satisfies TodosOutletContext} />
    </main>
  );
}
