import {
  sortOrderSchema,
  todoSortSchema,
  todoStatusSchema,
  type ListTodosQuery,
} from '@todo/shared';

export function readFiltersFromUrl(params: URLSearchParams): ListTodosQuery {
  return {
    status: todoStatusSchema.safeParse(params.get('status')).data,
    sort: todoSortSchema.safeParse(params.get('sort')).data ?? 'createdAt',
    order: sortOrderSchema.safeParse(params.get('order')).data ?? 'desc',
  };
}

export function toSearchParams(query: ListTodosQuery): URLSearchParams {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) if (value) params.set(key, value);
  return params;
}
