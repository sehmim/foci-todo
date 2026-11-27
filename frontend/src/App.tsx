import type { ListTodosQuery } from '@todo/shared';
import { useState } from 'react';
import { ErrorMessage } from './components/ErrorMessage';
import { Filters } from './components/Filters';
import { TodoDetail } from './components/TodoDetail';
import { TodoForm } from './components/TodoForm';
import { TodoList } from './components/TodoList';
import { useTodos } from './hooks/useTodos';

export function App() {
  const [query, setQuery] = useState<ListTodosQuery>({ sort: 'createdAt', order: 'desc' });
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const { todos, isLoading, error, version, create, update, setCompleted, remove } =
    useTodos(query);

  async function handleRemove(id: string) {
    const removed = await remove(id);
    if (removed && id === selectedId) setSelectedId(null);
  }

  return (
    <main className="mx-auto my-8 grid max-w-2xl gap-6 px-4">
      <h1 className="text-3xl font-bold">Todos</h1>
      <ErrorMessage message={error} />

      <TodoForm label="New todo" submitLabel="Add" onSubmit={create} />
      <Filters query={query} onChange={setQuery} />

      {isLoading ? (
        <p>Loading…</p>
      ) : (
        <TodoList
          todos={todos}
          onSelect={setSelectedId}
          onToggle={setCompleted}
          onRemove={handleRemove}
        />
      )}

      {selectedId && (
        <TodoDetail
          key={selectedId}
          id={selectedId}
          version={version}
          onUpdate={update}
          onClose={() => setSelectedId(null)}
        />
      )}
    </main>
  );
}
