import { randomUUID } from 'node:crypto';
import {
  isOverdue,
  todayUtc,
  type CreateTodoInput,
  type ListTodosQuery,
  type SortOrder,
  type Todo,
  type TodoStatus,
  type UpdateTodoInput,
} from '@todo/shared';
import { NotFoundError } from '../errors';
import type { TodoRepository } from '../models/todo.repository';

export class TodoService {
  constructor(
    private readonly repository: TodoRepository,
    private readonly now: () => Date = () => new Date(),
  ) {}

  async list({ status, sort = 'createdAt', order = 'asc' }: ListTodosQuery = {}): Promise<Todo[]> {
    const today = todayUtc(this.now());
    const todos = await this.repository.findAll();
    return todos
      .filter((todo) => matchesStatus(todo, status, today))
      .sort((a, b) => compare(a[sort], b[sort], order));
  }

  async get(id: string): Promise<Todo> {
    const todo = await this.repository.findById(id);
    if (!todo) throw notFound(id);
    return todo;
  }

  create(input: CreateTodoInput): Promise<Todo> {
    return this.save({
      id: randomUUID(),
      title: input.title,
      description: input.description ?? null,
      dueDate: input.dueDate ?? null,
      isCompleted: false,
      createdAt: this.now().toISOString(),
    });
  }

  async update(id: string, changes: UpdateTodoInput): Promise<Todo> {
    const todo = await this.get(id);
    return this.save({
      ...todo,
      title: changes.title ?? todo.title,
      // undefined keeps the current value; null clears it.
      description: changes.description === undefined ? todo.description : changes.description,
      dueDate: changes.dueDate === undefined ? todo.dueDate : changes.dueDate,
    });
  }

  async setCompleted(id: string, isCompleted: boolean): Promise<Todo> {
    return this.save({ ...(await this.get(id)), isCompleted });
  }

  async remove(id: string): Promise<void> {
    if (!(await this.repository.delete(id))) throw notFound(id);
  }

  private async save(todo: Todo): Promise<Todo> {
    await this.repository.save(todo);
    return todo;
  }
}

const notFound = (id: string) => new NotFoundError(`Todo ${id} not found`);

function matchesStatus(todo: Todo, status: TodoStatus | undefined, today: string): boolean {
  if (status === 'completed') return todo.isCompleted;
  if (status === 'incomplete') return !todo.isCompleted;
  if (status === 'overdue') return isOverdue(todo, today);
  return true;
}

/** Sorts in the given order, except that missing values (no due date) always go last. */
function compare(a: string | null, b: string | null, order: SortOrder): number {
  if (a === b) return 0;
  if (a === null) return 1;
  if (b === null) return -1;
  return order === 'asc' ? a.localeCompare(b) : b.localeCompare(a);
}
