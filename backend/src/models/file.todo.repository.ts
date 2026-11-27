import { mkdir } from 'node:fs/promises';
import { dirname } from 'node:path';
import { todoSchema, type Todo } from '@todo/shared';
import { readFileIfExists, writeFileAtomically } from '../utils/files';
import { InMemoryTodoRepository } from './todo.repository';

export class JsonFileTodoRepository extends InMemoryTodoRepository {
  private readonly filePath: string;
  private writeQueue: Promise<void> = Promise.resolve();

  private constructor(filePath: string, todos: Todo[]) {
    super(todos);
    this.filePath = filePath;
  }

  static async open(filePath: string): Promise<JsonFileTodoRepository> {
    await mkdir(dirname(filePath), { recursive: true });
    const raw = await readFileIfExists(filePath);
    return new JsonFileTodoRepository(filePath, raw === null ? [] : parseTodos(raw, filePath));
  }

  override async save(todo: Todo): Promise<void> {
    const previous = this.todos.get(todo.id);
    await super.save(todo);
    await this.persistOrUndo(() => {
      if (previous) this.todos.set(todo.id, previous);
      else this.todos.delete(todo.id);
    });
  }

  override async delete(id: string): Promise<boolean> {
    const previous = this.todos.get(id);
    if (!previous) return false;
    await super.delete(id);
    await this.persistOrUndo(() => this.todos.set(id, previous));
    return true;
  }

  private async persistOrUndo(undo: () => void): Promise<void> {
    try {
      await this.enqueueWrite();
    } catch (error) {
      undo();
      throw error;
    }
  }

  private enqueueWrite(): Promise<void> {
    const snapshot = JSON.stringify([...this.todos.values()], null, 2);
    const write = this.writeQueue.then(() => writeFileAtomically(this.filePath, snapshot));
    this.writeQueue = write.catch(() => {});
    return write;
  }
}

function parseTodos(raw: string, filePath: string): Todo[] {
  try {
    return todoSchema.array().parse(JSON.parse(raw));
  } catch (error) {
    throw new Error(`Corrupt todo data in ${filePath}`, { cause: error });
  }
}
