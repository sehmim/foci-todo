import {
  sortOrderSchema,
  todoSortSchema,
  todoStatusSchema,
  type ListTodosQuery,
} from '@todo/shared';

const LABELS: Record<string, string> = {
  completed: 'Completed',
  incomplete: 'Incomplete',
  overdue: 'Overdue',
  createdAt: 'Created date',
  dueDate: 'Due date',
  title: 'Title',
  asc: 'Ascending',
  desc: 'Descending',
};

type Props = {
  query: ListTodosQuery;
  onChange: (query: ListTodosQuery) => void;
};

/** Options come from the shared enums, so the UI can only send values the API accepts. */
export function Filters({ query, onChange }: Props) {
  return (
    <div className="flex flex-wrap gap-4">
      <label>
        Show
        <select
          value={query.status ?? ''}
          onChange={(e) =>
            onChange({
              ...query,
              status: e.target.value ? todoStatusSchema.parse(e.target.value) : undefined,
            })
          }
        >
          <option value="">All</option>
          <Options values={todoStatusSchema.options} />
        </select>
      </label>
      <label>
        Sort by
        <select
          value={query.sort}
          onChange={(e) => onChange({ ...query, sort: todoSortSchema.parse(e.target.value) })}
        >
          <Options values={todoSortSchema.options} />
        </select>
      </label>
      <label>
        Order
        <select
          value={query.order}
          onChange={(e) => onChange({ ...query, order: sortOrderSchema.parse(e.target.value) })}
        >
          <Options values={sortOrderSchema.options} />
        </select>
      </label>
    </div>
  );
}

function Options({ values }: { values: readonly string[] }) {
  return values.map((value) => (
    <option key={value} value={value}>
      {LABELS[value]}
    </option>
  ));
}
