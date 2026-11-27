import { randomUUID } from 'node:crypto';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Todo } from '@todo/shared';
import type { Express } from 'express';
import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '../src/app';
import { InMemoryTodoRepository } from '../src/models/todo.repository';
import { TodoService } from '../src/services/todo.service';

const NOW = new Date('2026-11-27T12:00:00.000Z');
const unknownId = randomUUID();

let app: Express;

beforeEach(() => {
  app = createApp({ service: new TodoService(new InMemoryTodoRepository(), () => NOW) });
});

async function createTodo(body: object = { title: 'Buy milk' }): Promise<Todo> {
  const res = await request(app).post('/api/todos').send(body).expect(201);
  return res.body;
}

describe('POST /api/todos', () => {
  it('creates a todo and returns its location', async () => {
    const res = await request(app)
      .post('/api/todos')
      .send({ title: 'Buy milk', description: 'Oat', dueDate: '2026-12-01' })
      .expect(201);

    expect(res.body).toEqual({
      id: expect.any(String),
      title: 'Buy milk',
      description: 'Oat',
      dueDate: '2026-12-01',
      isCompleted: false,
      createdAt: NOW.toISOString(),
    });
    expect(res.headers.location).toBe(`/api/todos/${res.body.id}`);
  });

  it('rejects invalid input with field-level details', async () => {
    const res = await request(app)
      .post('/api/todos')
      .send({ title: ' ', dueDate: '2026-02-30' })
      .expect(400);

    expect(res.body.error.message).toBe('Validation failed');
    expect(res.body.error.details).toEqual([
      { path: 'title', message: 'Title is required' },
      { path: 'dueDate', message: 'Due date must be a valid YYYY-MM-DD date' },
    ]);
  });

  it('rejects server-owned fields', async () => {
    await request(app).post('/api/todos').send({ title: 'x', isCompleted: true }).expect(400);
  });

  it('rejects a malformed JSON body', async () => {
    const res = await request(app)
      .post('/api/todos')
      .set('Content-Type', 'application/json')
      .send('{"title": ')
      .expect(400);

    expect(res.body).toEqual({ error: { message: 'Malformed JSON body' } });
  });
});

describe('GET /api/todos', () => {
  it('lists todos', async () => {
    const todo = await createTodo();
    const res = await request(app).get('/api/todos').expect(200);
    expect(res.body).toEqual([todo]);
  });

  it('filters and sorts via query parameters', async () => {
    const done = await createTodo({ title: 'b' });
    await request(app).post(`/api/todos/${done.id}/complete`).expect(200);
    await createTodo({ title: 'a' });
    await createTodo({ title: 'c' });

    const res = await request(app)
      .get('/api/todos')
      .query({ status: 'incomplete', sort: 'title', order: 'desc' })
      .expect(200);

    expect(res.body.map((todo: Todo) => todo.title)).toEqual(['c', 'a']);
  });

  it('rejects unknown filter values', async () => {
    const res = await request(app).get('/api/todos?status=someday').expect(400);
    expect(res.body.error.details[0].path).toBe('status');
  });
});

describe('GET /api/todos/:id', () => {
  it('returns the todo', async () => {
    const todo = await createTodo();
    const res = await request(app).get(`/api/todos/${todo.id}`).expect(200);
    expect(res.body).toEqual(todo);
  });

  it('returns 404 for an unknown id', async () => {
    const res = await request(app).get(`/api/todos/${unknownId}`).expect(404);
    expect(res.body).toEqual({ error: { message: `Todo ${unknownId} not found` } });
  });
});

describe('PATCH /api/todos/:id', () => {
  it('updates the given fields', async () => {
    const todo = await createTodo({ title: 'Buy milk', dueDate: '2026-12-01' });
    const res = await request(app)
      .patch(`/api/todos/${todo.id}`)
      .send({ title: 'Buy bread', dueDate: null })
      .expect(200);

    expect(res.body).toEqual({ ...todo, title: 'Buy bread', dueDate: null });
  });

  it('rejects invalid input', async () => {
    const todo = await createTodo();
    await request(app).patch(`/api/todos/${todo.id}`).send({ title: '' }).expect(400);
  });

  it('cannot change completion status', async () => {
    const todo = await createTodo();
    await request(app).patch(`/api/todos/${todo.id}`).send({ isCompleted: true }).expect(400);
  });

  it('returns 404 for an unknown id', async () => {
    await request(app).patch(`/api/todos/${unknownId}`).send({ title: 'x' }).expect(404);
  });
});

describe('POST /api/todos/:id/complete and /incomplete', () => {
  it('toggles completion and is idempotent', async () => {
    const todo = await createTodo();

    for (const action of ['complete', 'complete', 'incomplete', 'incomplete'] as const) {
      const res = await request(app).post(`/api/todos/${todo.id}/${action}`).expect(200);
      expect(res.body.isCompleted).toBe(action === 'complete');
    }
  });

  it('returns 404 for an unknown id', async () => {
    await request(app).post(`/api/todos/${unknownId}/complete`).expect(404);
    await request(app).post(`/api/todos/${unknownId}/incomplete`).expect(404);
  });
});

describe('DELETE /api/todos/:id', () => {
  it('deletes the todo', async () => {
    const todo = await createTodo();
    await request(app).delete(`/api/todos/${todo.id}`).expect(204);
    await request(app).get(`/api/todos/${todo.id}`).expect(404);
  });

  it('returns 404 for an unknown id', async () => {
    await request(app).delete(`/api/todos/${unknownId}`).expect(404);
  });
});

describe('error handling', () => {
  it('returns JSON 404 for unknown API routes', async () => {
    const res = await request(app).get('/api/nope').expect(404);
    expect(res.body).toEqual({ error: { message: 'Route GET /api/nope not found' } });
  });

  it('hides internal errors behind a generic 500', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const broken = new InMemoryTodoRepository();
    vi.spyOn(broken, 'findAll').mockRejectedValue(new Error('disk on fire'));
    const brokenApp = createApp({ service: new TodoService(broken) });

    const res = await request(brokenApp).get('/api/todos').expect(500);

    expect(res.body).toEqual({ error: { message: 'Internal server error' } });
  });

  it('treats a badly encoded URL as a client error', async () => {
    const res = await request(app).get('/api/todos/%E0%A4%A').expect(400);
    expect(res.body.error.message).toEqual(expect.any(String));
  });
});

describe('HTTP caching', () => {
  it('answers a repeated GET with 304 Not Modified when nothing changed', async () => {
    await createTodo();
    const { etag } = (await request(app).get('/api/todos').expect(200)).headers;
    expect(etag).toEqual(expect.any(String));
    await request(app).get('/api/todos').set('If-None-Match', String(etag)).expect(304);
  });
});

describe('GET /api/health', () => {
  it('reports that the API is up', async () => {
    await request(app).get('/api/health').expect(200, { status: 'ok' });
  });
});

describe('serving the frontend', () => {
  let webDir: string;
  let web: Express;

  beforeEach(async () => {
    webDir = await mkdtemp(join(tmpdir(), 'web-'));
    await mkdir(join(webDir, 'assets'));
    await writeFile(join(webDir, 'index.html'), '<div id="root"></div>');
    await writeFile(join(webDir, 'assets', 'index-3fa9c1.js'), 'console.log(1)');
    web = createApp({
      service: new TodoService(new InMemoryTodoRepository()),
      frontendDir: webDir,
    });
  });

  afterEach(() => rm(webDir, { recursive: true, force: true }));

  it('returns the app shell for client-side routes but keeps API 404s as JSON', async () => {
    const page = await request(web).get('/todos/123').expect(200).expect('Content-Type', /html/);
    expect(page.text).toContain('<div id="root">');
    await request(web).get('/api/nope').expect(404).expect('Content-Type', /json/);
  });

  it('caches hashed assets for a year but always revalidates index.html', async () => {
    await request(web)
      .get('/assets/index-3fa9c1.js')
      .expect(200)
      .expect('Cache-Control', 'public, max-age=31536000, immutable');
    await request(web).get('/').expect(200).expect('Cache-Control', 'public, max-age=0');
  });

  it('returns 404 for a missing asset instead of the app shell', async () => {
    await request(web).get('/assets/index-old.js').expect(404).expect('Content-Type', /json/);
  });
});
