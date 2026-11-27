import { randomUUID } from 'node:crypto';
import type { CreateTodoInput, ListTodosQuery } from '@todo/shared';
import { describe, expect, it } from 'vitest';
import { NotFoundError } from '../src/errors';
import { InMemoryTodoRepository } from '../src/models/todo.repository';
import { TodoService } from '../src/services/todo.service';

const NOW = new Date('2026-11-27T12:00:00.000Z');

/** A clock that ticks one second per call, so createdAt values are distinct and ordered. */
function createService() {
  let ticks = 0;
  return new TodoService(
    new InMemoryTodoRepository(),
    () => new Date(NOW.getTime() + ticks++ * 1000),
  );
}

async function seed(service: TodoService, ...inputs: CreateTodoInput[]) {
  for (const input of inputs) await service.create(input);
}

const titles = async (service: TodoService, query?: ListTodosQuery) =>
  (await service.list(query)).map((todo) => todo.title);

describe('TodoService', () => {
  it('creates a todo with defaults and server-owned fields', async () => {
    const todo = await createService().create({ title: 'Buy milk' });
    expect(todo).toEqual({
      id: expect.any(String),
      title: 'Buy milk',
      description: null,
      dueDate: null,
      isCompleted: false,
      createdAt: NOW.toISOString(),
    });
  });

  it('gets a todo by id', async () => {
    const service = createService();
    const todo = await service.create({ title: 'Buy milk' });
    expect(await service.get(todo.id)).toEqual(todo);
  });

  it('updates only the given fields and clears fields set to null', async () => {
    const service = createService();
    const todo = await service.create({
      title: 'Buy milk',
      description: 'Oat',
      dueDate: '2026-12-01',
    });

    const updated = await service.update(todo.id, { title: 'Buy bread', description: null });

    expect(updated).toEqual({ ...todo, title: 'Buy bread', description: null });
    expect(await service.get(todo.id)).toEqual(updated);
  });

  it('marks a todo completed and incomplete', async () => {
    const service = createService();
    const todo = await service.create({ title: 'Buy milk' });

    expect((await service.setCompleted(todo.id, true)).isCompleted).toBe(true);
    expect((await service.setCompleted(todo.id, false)).isCompleted).toBe(false);
  });

  it('removes a todo', async () => {
    const service = createService();
    const todo = await service.create({ title: 'Buy milk' });
    await service.remove(todo.id);
    expect(await service.list()).toEqual([]);
  });

  it.each([
    ['get', (s: TodoService, id: string) => s.get(id)],
    ['update', (s: TodoService, id: string) => s.update(id, { title: 'x' })],
    ['setCompleted', (s: TodoService, id: string) => s.setCompleted(id, true)],
    ['remove', (s: TodoService, id: string) => s.remove(id)],
  ])('%s throws NotFoundError for an unknown id', async (_name, action) => {
    await expect(action(createService(), randomUUID())).rejects.toBeInstanceOf(NotFoundError);
  });

  describe('list', () => {
    it.each([
      { status: undefined, expected: ['done', 'late', 'upcoming', 'someday'] },
      { status: 'completed', expected: ['done'] },
      { status: 'incomplete', expected: ['late', 'upcoming', 'someday'] },
      { status: 'overdue', expected: ['late'] },
    ] as const)('filters by status $status', async ({ status, expected }) => {
      const service = createService();
      const done = await service.create({ title: 'done', dueDate: '2026-11-01' });
      await service.setCompleted(done.id, true);
      await seed(
        service,
        { title: 'late', dueDate: '2026-11-26' },
        { title: 'upcoming', dueDate: '2026-11-27' },
        { title: 'someday' },
      );

      expect(await titles(service, { status })).toEqual(expected);
    });

    it('sorts by creation date, oldest first by default', async () => {
      const service = createService();
      await seed(service, { title: 'b' }, { title: 'a' }, { title: 'c' });
      expect(await titles(service)).toEqual(['b', 'a', 'c']);
      expect(await titles(service, { order: 'desc' })).toEqual(['c', 'a', 'b']);
    });

    it('sorts by title', async () => {
      const service = createService();
      await seed(service, { title: 'banana' }, { title: 'Apple' }, { title: 'cherry' });
      expect(await titles(service, { sort: 'title' })).toEqual(['Apple', 'banana', 'cherry']);
      expect(await titles(service, { sort: 'title', order: 'desc' })).toEqual([
        'cherry',
        'banana',
        'Apple',
      ]);
    });

    it('sorts by due date with undated todos last in either order', async () => {
      const service = createService();
      await seed(
        service,
        { title: 'none' },
        { title: 'dec', dueDate: '2026-12-01' },
        { title: 'nov', dueDate: '2026-11-30' },
      );
      expect(await titles(service, { sort: 'dueDate' })).toEqual(['nov', 'dec', 'none']);
      expect(await titles(service, { sort: 'dueDate', order: 'desc' })).toEqual([
        'dec',
        'nov',
        'none',
      ]);
    });
  });
});
