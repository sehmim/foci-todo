import { isOverdue, todayUtc, type Todo } from '@todo/shared';
import { NavLink, useLocation } from 'react-router';
import { cx } from '../utils/cx';

type Props = {
  todos: Todo[];
  onToggle: (id: string, isCompleted: boolean) => void;
  onRemove: (id: string) => void;
};

export function TodoList({ todos, onToggle, onRemove }: Props) {
  const { search: currentFilters } = useLocation();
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
          <NavLink
            to={{ pathname: `/todos/${todo.id}`, search: currentFilters }}
            className={({ isActive }) =>
              cx(
                'flex-1 hover:underline',
                isActive && 'font-semibold',
                todo.isCompleted && 'line-through opacity-60',
              )
            }
          >
            {todo.title}
          </NavLink>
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
