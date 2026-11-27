import type { Todo } from '@todo/shared';

/** Storage port: services depend on this, never on a concrete store. */
export interface TodoRepository {
  findAll(): Promise<Todo[]>;
  findById(id: string): Promise<Todo | undefined>;
  /** Inserts a new todo or replaces the one with the same id. */
  save(todo: Todo): Promise<void>;
  /** Resolves to false when no todo had that id. */
  delete(id: string): Promise<boolean>;
}

export class InMemoryTodoRepository implements TodoRepository {
  protected readonly todos: Map<string, Todo>;

  constructor(todos: Todo[] = []) {
    this.todos = new Map(todos.map((todo) => [todo.id, todo]));
  }

  async findAll(): Promise<Todo[]> {
    return [...this.todos.values()];
  }

  async findById(id: string): Promise<Todo | undefined> {
    return this.todos.get(id);
  }

  async save(todo: Todo): Promise<void> {
    this.todos.set(todo.id, todo);
  }

  async delete(id: string): Promise<boolean> {
    return this.todos.delete(id);
  }
}
