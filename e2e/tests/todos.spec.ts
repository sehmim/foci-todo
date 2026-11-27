import { expect, test } from '@playwright/test';

test('manages a todo through its whole lifecycle', async ({ page }) => {
  await page.goto('/');
  const newTodo = page.getByRole('form', { name: 'New todo' });

  // Add: the shared schema validates in the browser before anything is sent.
  await newTodo.getByRole('button', { name: 'Add' }).click();
  await expect(newTodo.getByText('Title is required')).toBeVisible();

  await newTodo.getByLabel('Title').fill('Buy milk');
  await newTodo.getByLabel('Due date').fill('2099-12-31');
  await newTodo.getByRole('button', { name: 'Add' }).click();

  // List
  const item = page.getByRole('listitem').filter({ hasText: 'Buy milk' });
  await expect(item).toContainText('Due 2099-12-31');
  await expect(newTodo.getByLabel('Title')).toHaveValue('');

  // View
  await item.getByRole('button', { name: 'Buy milk', exact: true }).click();
  await expect(page.getByRole('region', { name: 'Buy milk' })).toContainText('Not completed');

  // Update
  const detail = page.getByRole('region', { name: 'Buy milk' });
  await detail.getByRole('button', { name: 'Edit' }).click();
  await detail.getByLabel('Title').fill('Buy oat milk');
  await detail.getByLabel('Description').fill('The barista one');
  await detail.getByRole('button', { name: 'Save' }).click();
  const updated = page.getByRole('region', { name: 'Buy oat milk' });
  await expect(updated).toContainText('The barista one');

  // Complete, and check the status filter agrees
  const row = page.getByRole('listitem').filter({ hasText: 'Buy oat milk' });
  const checkbox = row.getByRole('checkbox');
  await checkbox.click();
  await expect(checkbox).toBeChecked();
  await expect(updated).toContainText('Completed');

  const show = page.getByLabel('Show');
  await show.selectOption('incomplete');
  await expect(row).toHaveCount(0);
  await show.selectOption('completed');
  await expect(row).toBeVisible();
  await show.selectOption('');

  // Incomplete
  await checkbox.click();
  await expect(checkbox).not.toBeChecked();

  // Survives a reload (data comes from the server)
  await page.reload();
  await expect(row).toBeVisible();

  // Delete
  await row.getByRole('button', { name: 'Delete "Buy oat milk"' }).click();
  await expect(row).toHaveCount(0);
});
