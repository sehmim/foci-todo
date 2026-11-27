import type { UpdateTodoInput } from '@todo/shared';
import { useId, useState } from 'react';
import { useTodo } from '../hooks/useTodos';
import { ErrorMessage } from './ErrorMessage';
import { TodoForm } from './TodoForm';

type Props = {
  id: string;
  refreshKey: number;
  onUpdate: (id: string, changes: UpdateTodoInput) => Promise<boolean>;
  onClose: () => void;
};

export function TodoDetail({ id, refreshKey, onUpdate, onClose }: Props) {
  const { todo, error } = useTodo(id, refreshKey);
  const [isEditing, setIsEditing] = useState(false);
  const headingId = useId();

  if (error) {
    return (
      <div className="flex items-center gap-3">
        <ErrorMessage message={error} />
        <button type="button" onClick={onClose}>
          Close
        </button>
      </div>
    );
  }
  if (!todo) return <p>Loading…</p>;

  async function handleSave(changes: UpdateTodoInput) {
    const saved = await onUpdate(id, changes);
    if (saved) setIsEditing(false);
    return saved;
  }

  return (
    <section
      className="grid gap-4 rounded-lg border border-gray-400/60 p-4"
      aria-labelledby={headingId}
    >
      <title>{`${todo.title} · Todos`}</title>
      <h2 id={headingId} className="text-xl font-semibold">
        {todo.title}
      </h2>
      {isEditing ? (
        <TodoForm
          ariaLabel="Edit todo"
          submitLabel="Save"
          initial={todo}
          onSubmit={handleSave}
          onCancel={() => setIsEditing(false)}
        />
      ) : (
        <>
          <dl className="grid grid-cols-[max-content_1fr] gap-x-4 gap-y-1 text-sm [&>dt]:font-medium">
            <dt>Description</dt>
            <dd>{todo.description ?? '—'}</dd>
            <dt>Due date</dt>
            <dd>{todo.dueDate ?? '—'}</dd>
            <dt>Status</dt>
            <dd>{todo.isCompleted ? 'Completed' : 'Not completed'}</dd>
            <dt>Created</dt>
            <dd>{new Date(todo.createdAt).toLocaleString()}</dd>
          </dl>
          <div className="flex gap-2">
            <button type="button" onClick={() => setIsEditing(true)}>
              Edit
            </button>
            <button type="button" onClick={onClose}>
              Close
            </button>
          </div>
        </>
      )}
    </section>
  );
}
