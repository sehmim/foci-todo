import { describe, expect, it } from 'vitest';
import { createTodoSchema, updateTodoSchema } from '../src/todo.schema';

describe('createTodoSchema', () => {
  it('trims the title and leaves optional fields absent', () => {
    expect(createTodoSchema.parse({ title: '  Buy milk  ' })).toEqual({ title: 'Buy milk' });
  });

  it.each([
    { case: 'empty', title: '' },
    { case: 'whitespace only', title: '   ' },
    { case: 'over 200 chars', title: 'x'.repeat(201) },
  ])('rejects a title that is $case', ({ title }) => {
    expect(createTodoSchema.safeParse({ title }).success).toBe(false);
  });

  it.each(['2026-12-31', '2028-02-29'])('accepts the real date %s', (dueDate) => {
    expect(createTodoSchema.safeParse({ title: 'x', dueDate }).success).toBe(true);
  });

  it.each(['2026-02-30', '2027-02-29', '2026-13-01', '27-11-2026', '2026-11-27T00:00:00Z'])(
    'rejects the invalid date %s',
    (dueDate) => {
      expect(createTodoSchema.safeParse({ title: 'x', dueDate }).success).toBe(false);
    },
  );

  it('rejects server-owned fields', () => {
    expect(createTodoSchema.safeParse({ title: 'x', isCompleted: true }).success).toBe(false);
  });
});

describe('updateTodoSchema', () => {
  it('accepts a partial update', () => {
    expect(updateTodoSchema.parse({ dueDate: '2026-12-01' })).toEqual({ dueDate: '2026-12-01' });
  });

  it('accepts null to clear optional fields', () => {
    expect(updateTodoSchema.parse({ description: null, dueDate: null })).toEqual({
      description: null,
      dueDate: null,
    });
  });

  it('does not allow the title to be cleared', () => {
    expect(updateTodoSchema.safeParse({ title: null }).success).toBe(false);
  });

  it.each(['id', 'createdAt', 'isCompleted'])('rejects the read-only field %s', (field) => {
    expect(updateTodoSchema.safeParse({ [field]: 'x' }).success).toBe(false);
  });
});
