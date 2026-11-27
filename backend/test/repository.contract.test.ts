import { randomUUID } from 'node:crypto';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Todo } from '@todo/shared';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { JsonFileTodoRepository } from '../src/models/file.todo.repository';
import { InMemoryTodoRepository, type TodoRepository } from '../src/models/todo.repository';

const makeTodo = (overrides: Partial<Todo> = {}): Todo => ({
  id: randomUUID(),
  title: 'Write tests',
  description: null,
  dueDate: null,
  isCompleted: false,
  createdAt: '2026-11-27T10:00:00.000Z',
  ...overrides,
});

let dir: string;
let file: string;

beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), 'todos-'));
  file = join(dir, 'todos.json');
});

afterEach(() => rm(dir, { recursive: true, force: true }));

const makeEveryWriteFail = () => mkdir(`${file}.tmp`);

describe.each<[string, () => Promise<TodoRepository>]>([
  ['InMemoryTodoRepository', async () => new InMemoryTodoRepository()],
  ['JsonFileTodoRepository', () => JsonFileTodoRepository.open(file)],
])('%s meets the TodoRepository contract', (_name, createRepository) => {
  let repository: TodoRepository;

  beforeEach(async () => {
    repository = await createRepository();
  });

  it('starts empty', async () => {
    expect(await repository.findAll()).toEqual([]);
  });

  it('saves a todo and finds it by id', async () => {
    const todo = makeTodo();
    await repository.save(todo);
    expect(await repository.findById(todo.id)).toEqual(todo);
  });

  it('returns undefined for an unknown id', async () => {
    expect(await repository.findById(randomUUID())).toBeUndefined();
  });

  it('lists todos in insertion order', async () => {
    const first = makeTodo({ title: 'first' });
    const second = makeTodo({ title: 'second' });
    await repository.save(first);
    await repository.save(second);
    expect(await repository.findAll()).toEqual([first, second]);
  });

  it('replaces a todo saved with an existing id', async () => {
    const todo = makeTodo();
    await repository.save(todo);
    await repository.save({ ...todo, isCompleted: true });
    expect(await repository.findAll()).toEqual([{ ...todo, isCompleted: true }]);
  });

  it('deletes a todo and reports whether it existed', async () => {
    const todo = makeTodo();
    await repository.save(todo);
    expect(await repository.delete(todo.id)).toBe(true);
    expect(await repository.delete(todo.id)).toBe(false);
    expect(await repository.findAll()).toEqual([]);
  });
});

describe('JsonFileTodoRepository', () => {
  it('persists todos across restarts', async () => {
    const kept = makeTodo({ title: 'kept' });
    const deleted = makeTodo({ title: 'deleted' });
    const before = await JsonFileTodoRepository.open(file);
    await before.save(kept);
    await before.save(deleted);
    await before.delete(deleted.id);

    const after = await JsonFileTodoRepository.open(file);
    expect(await after.findAll()).toEqual([kept]);
  });

  it('keeps every change when writes overlap', async () => {
    const repository = await JsonFileTodoRepository.open(file);
    const todos = Array.from({ length: 25 }, (_, i) => makeTodo({ title: `todo ${i}` }));
    await Promise.all(todos.map((todo) => repository.save(todo)));

    const reopened = await JsonFileTodoRepository.open(file);
    expect(await reopened.findAll()).toEqual(todos);
  });

  it('undoes the in-memory change when a write fails', async () => {
    const repository = await JsonFileTodoRepository.open(file);
    const kept = makeTodo({ title: 'kept' });
    await repository.save(kept);
    await makeEveryWriteFail();

    await expect(repository.save(makeTodo({ title: 'ghost' }))).rejects.toThrow();
    await expect(repository.save({ ...kept, title: 'renamed' })).rejects.toThrow();
    await expect(repository.delete(kept.id)).rejects.toThrow();

    expect(await repository.findAll()).toEqual([kept]);
  });

  it('creates missing parent directories', async () => {
    const nested = join(dir, 'a', 'b', 'todos.json');
    const repository = await JsonFileTodoRepository.open(nested);
    await repository.save(makeTodo());
    expect(JSON.parse(await readFile(nested, 'utf8'))).toHaveLength(1);
  });

  it.each([
    { case: 'invalid JSON', content: '{not json' },
    { case: 'data that does not match the schema', content: '[{"title": 42}]' },
  ])('refuses to start on $case', async ({ content }) => {
    await writeFile(file, content);
    await expect(JsonFileTodoRepository.open(file)).rejects.toThrow('Corrupt todo data');
  });
});
