import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import { todoSchema, type Todo } from '@todo/shared';
import { InMemoryTodoRepository } from './todo.repository';

/**
 * Serves reads from memory and writes the whole list to a JSON file after every change.
 * ponytail: single process only; implement TodoRepository on a database for multiple instances.
 */
export class JsonFileTodoRepository extends InMemoryTodoRepository {
  private readonly filePath: string;
  private writes: Promise<void> = Promise.resolve();

  private constructor(filePath: string, todos: Todo[]) {
    super(todos);
    this.filePath = filePath;
  }

  static async open(filePath: string): Promise<JsonFileTodoRepository> {
    await mkdir(dirname(filePath), { recursive: true });
    return new JsonFileTodoRepository(filePath, await load(filePath));
  }

  override async save(todo: Todo): Promise<void> {
    await super.save(todo);
    await this.persist();
  }

  override async delete(id: string): Promise<boolean> {
    const deleted = await super.delete(id);
    if (deleted) await this.persist();
    return deleted;
  }

  /**
   * Writes are queued so they land in order, and each goes to a temp file that is then
   * renamed, so a crash mid-write can never leave a half-written file behind.
   */
  private persist(): Promise<void> {
    const json = JSON.stringify([...this.todos.values()], null, 2);
    const tempPath = `${this.filePath}.tmp`;
    const write = this.writes.then(async () => {
      await writeFile(tempPath, json);
      await rename(tempPath, this.filePath);
    });
    this.writes = write.catch(() => {}); // one failed write must not block the ones after it
    return write;
  }
}

async function load(filePath: string): Promise<Todo[]> {
  let raw: string;
  try {
    raw = await readFile(filePath, 'utf8');
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return [];
    throw error;
  }
  try {
    return todoSchema.array().parse(JSON.parse(raw));
  } catch (error) {
    throw new Error(`Corrupt todo data in ${filePath}`, { cause: error });
  }
}
