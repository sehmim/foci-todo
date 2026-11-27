import { expect, test } from '@playwright/test';

test('manages a todo through its whole lifecycle', async ({ page }) => {
  const newTodo = page.getByRole('form', { name: 'New todo' });
  const row = (title: string) => page.getByRole('listitem').filter({ hasText: title });
  const detail = (title: string) => page.getByRole('region', { name: title });
  const checkbox = row('Buy oat milk').getByRole('checkbox');
  const statusFilter = page.getByLabel('Show');

  await page.goto('/');

  await test.step('validates in the browser before sending', async () => {
    await newTodo.getByRole('button', { name: 'Add' }).click();
    await expect(newTodo.getByText('Title is required')).toBeVisible();
  });

  await test.step('adds a todo and lists it', async () => {
    await newTodo.getByLabel('Title').fill('Buy milk');
    await newTodo.getByLabel('Due date').fill('2099-12-31');
    await newTodo.getByRole('button', { name: 'Add' }).click();
    await expect(row('Buy milk')).toContainText('Due 2099-12-31');
    await expect(newTodo.getByLabel('Title')).toHaveValue('');
  });

  await test.step('opens the todo at its own URL', async () => {
    await row('Buy milk').getByRole('link', { name: 'Buy milk' }).click();
    await expect(page).toHaveURL(/\/todos\/[0-9a-f-]{36}$/);
    await expect(detail('Buy milk')).toContainText('Not completed');
  });

  await test.step('updates the title and description', async () => {
    await detail('Buy milk').getByRole('button', { name: 'Edit' }).click();
    await detail('Buy milk').getByLabel('Title').fill('Buy oat milk');
    await detail('Buy milk').getByLabel('Description').fill('The barista one');
    await detail('Buy milk').getByRole('button', { name: 'Save' }).click();
    await expect(detail('Buy oat milk')).toContainText('The barista one');
  });

  await test.step('reopens the todo after a reload of its URL', async () => {
    await page.reload();
    await expect(detail('Buy oat milk')).toContainText('The barista one');
    await expect(page).toHaveTitle('Buy oat milk · Todos');
  });

  await test.step('completes the todo and filters by status in the URL', async () => {
    await checkbox.click();
    await expect(checkbox).toBeChecked();
    await expect(detail('Buy oat milk')).toContainText('Completed');

    await statusFilter.selectOption('incomplete');
    await expect(page).toHaveURL(/status=incomplete/);
    await expect(row('Buy oat milk')).toHaveCount(0);

    await statusFilter.selectOption('completed');
    await expect(row('Buy oat milk')).toBeVisible();
    await page.reload();
    await expect(statusFilter).toHaveValue('completed');
    await statusFilter.selectOption('');
  });

  await test.step('marks the todo incomplete', async () => {
    await checkbox.click();
    await expect(checkbox).not.toBeChecked();
  });

  await test.step('closes the details and returns to the list', async () => {
    await detail('Buy oat milk').getByRole('button', { name: 'Close' }).click();
    await expect(page).not.toHaveURL(/\/todos\//);
    await expect(detail('Buy oat milk')).toHaveCount(0);
  });

  await test.step('deletes the todo', async () => {
    await row('Buy oat milk').getByRole('button', { name: 'Delete "Buy oat milk"' }).click();
    await expect(row('Buy oat milk')).toHaveCount(0);
  });
});

test('shows not-found states for unknown pages and todos', async ({ page }) => {
  await page.goto('/no-such-page');
  await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible();
  await page.getByRole('link', { name: 'Back to your todos' }).click();
  await expect(page.getByRole('heading', { name: 'Todos' })).toBeVisible();

  const missingId = '00000000-0000-4000-8000-000000000000';
  await page.goto(`/todos/${missingId}`);
  await expect(page.getByRole('alert')).toContainText(`Todo ${missingId} not found`);
});
