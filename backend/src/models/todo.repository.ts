import type { Todo } from '@todo/shared';

export interface TodoRepository {
  findAll(): Promise<Todo[]>;
  findById(id: string): Promise<Todo | undefined>;
  save(todo: Todo): Promise<void>;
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
