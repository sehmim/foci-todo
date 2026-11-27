import { isOverdue, todayUtc, type Todo } from '@todo/shared';

type Props = {
  todos: Todo[];
  onSelect: (id: string) => void;
  onToggle: (id: string, isCompleted: boolean) => void;
  onRemove: (id: string) => void;
};

export function TodoList({ todos, onSelect, onToggle, onRemove }: Props) {
  if (todos.length === 0) return <p className="text-sm opacity-70">No todos to show.</p>;

  const today = todayUtc();
  return (
    <ul className="divide-y divide-gray-400/30">
      {todos.map((todo) => (
        <li key={todo.id} className="flex items-center gap-3 py-2">
          <input
            type="checkbox"
            className="size-4 accent-blue-600"
            checked={todo.isCompleted}
            onChange={(e) => onToggle(todo.id, e.target.checked)}
            aria-label={`Mark "${todo.title}" as completed`}
          />
          <button
            type="button"
            className={`flex-1 border-0 p-0 text-left hover:bg-transparent hover:underline ${
              todo.isCompleted ? 'line-through opacity-60' : ''
            }`}
            onClick={() => onSelect(todo.id)}
          >
            {todo.title}
          </button>
          {todo.dueDate && <span className="text-sm opacity-70">Due {todo.dueDate}</span>}
          {isOverdue(todo, today) && (
            <span className="text-sm font-medium text-red-600 dark:text-red-400">Overdue</span>
          )}
          <button
            type="button"
            className="text-sm"
            onClick={() => onRemove(todo.id)}
            aria-label={`Delete "${todo.title}"`}
          >
            Delete
          </button>
        </li>
      ))}
    </ul>
  );
}
