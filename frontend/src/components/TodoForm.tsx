import {
  blankToNull,
  createTodoSchema,
  toFieldErrors,
  type CreateTodoInput,
  type FieldError,
  type Todo,
} from '@todo/shared';
import { useState, type FormEvent } from 'react';
import { ErrorMessage } from './ErrorMessage';

type Props = {
  ariaLabel: string;
  submitLabel: string;
  initial?: Todo;
  onSubmit: (input: CreateTodoInput) => Promise<boolean>;
  onCancel?: () => void;
};

export function TodoForm({ ariaLabel, submitLabel, initial, onSubmit, onCancel }: Props) {
  const [title, setTitle] = useState(initial?.title ?? '');
  const [description, setDescription] = useState(initial?.description ?? '');
  const [dueDate, setDueDate] = useState(initial?.dueDate ?? '');
  const [errors, setErrors] = useState<FieldError[]>([]);

  const errorFor = (path: string) => errors.find((error) => error.path === path)?.message;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const result = createTodoSchema.safeParse({
      title,
      description,
      dueDate: blankToNull(dueDate),
    });
    if (!result.success) {
      setErrors(toFieldErrors(result.error));
      return;
    }
    setErrors([]);
    const saved = await onSubmit(result.data);
    if (saved && !initial) {
      setTitle('');
      setDescription('');
      setDueDate('');
    }
  }

  return (
    <form aria-label={ariaLabel} className="grid gap-3" onSubmit={handleSubmit} noValidate>
      <label>
        Title
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          required
          maxLength={200}
          aria-invalid={Boolean(errorFor('title'))}
        />
      </label>
      <ErrorMessage message={errorFor('title')} />

      <label>
        Description
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          maxLength={2000}
          rows={2}
        />
      </label>
      <ErrorMessage message={errorFor('description')} />

      <label>
        Due date
        <input
          type="date"
          value={dueDate}
          onChange={(e) => setDueDate(e.target.value)}
          aria-invalid={Boolean(errorFor('dueDate'))}
        />
      </label>
      <ErrorMessage message={errorFor('dueDate')} />

      <div className="flex gap-2">
        <button
          type="submit"
          className="border-transparent bg-blue-600 text-white hover:bg-blue-700"
        >
          {submitLabel}
        </button>
        {onCancel && (
          <button type="button" onClick={onCancel}>
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}
