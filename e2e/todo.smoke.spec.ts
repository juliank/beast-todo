import { test, expect } from '@playwright/test';

// Helper to add a task
async function addTask(page, title: string, desc?: string){
  await page.getByPlaceholder('What needs to be done?').fill(title);
  if(desc){
    await page.getByLabel('Description (optional)').fill(desc);
  }
  const addBtn = page.getByRole('button', { name: 'Add task' });
  await expect(addBtn).toBeEnabled();
  await addBtn.click();
}

test.describe('Todo basic flows', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
  });

  test('add + edit + complete + undo', async ({ page }) => {
    await addTask(page, 'Task A', 'First');
    await addTask(page, 'Task B');
    const list = page.locator('#todo-list li');
    await expect(list).toHaveCount(2);

    // Mark first complete
    await list.nth(0).locator('input.toggle').check();
    await expect(list.nth(0)).toHaveClass(/completed/);

    // Undo (Ctrl+Z)
    await page.keyboard.press('Control+Z');
    await expect(list.nth(0)).not.toHaveClass(/completed/);

    // Edit second
  await list.nth(1).getByRole('button', { name: 'Edit task' }).click();
    await list.nth(1).locator('.edit-title').fill('Task B Edited');
  await list.nth(1).getByRole('button', { name: 'Save edits' }).click();
    await expect(list.nth(1).locator('[data-field="title"]').first()).toHaveText('Task B Edited');
  });

  test('reorder via move buttons', async ({ page }) => {
    await addTask(page, 'One');
    await addTask(page, 'Two');
    await addTask(page, 'Three');
    const list = page.locator('#todo-list li');
    await expect(list.first().locator('[data-field="title"]').first()).toHaveText('Three');
    // Move bottom item up twice (the item with text 'One')
    const firstMoveUp = await list.locator('button.move-up').last();
    await firstMoveUp.click();
    await firstMoveUp.click();
    // After two moves, original 'One' should be at top
    await expect(list.first().locator('[data-field="title"]').first()).toHaveText('One');
  });

  test('theme toggle persists', async ({ page, context }) => {
    const toggle = page.getByRole('button', { name: /theme/i });
    await toggle.click();
    const bodyClass = await page.locator('body').getAttribute('class');
    // Reload
    await page.reload();
    const bodyClassReload = await page.locator('body').getAttribute('class');
    expect(bodyClassReload).toBe(bodyClass); // persisted
  });

  test('export/import round trip', async ({ page, context, browser }) => {
    await addTask(page, 'ExportMe');
    // Intercept download
    const [ download ] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: 'Export' }).click()
    ]);
    const path = await download.path();
    expect(path).toBeTruthy();

    // Delete the item then import back
  await page.locator('#todo-list li').first().getByRole('button', { name: 'Delete task' }).click();
    await page.on('dialog', d => d.accept());

    // Trigger import file chooser
  const importBtn = page.getByRole('button', { name: 'Import' });
    const [ fileChooser ] = await Promise.all([
      page.waitForEvent('filechooser'),
      importBtn.click()
    ]);
    await fileChooser.setFiles(path!);
    await expect(page.locator('#todo-list li')).toHaveCount(1);
    await expect(page.locator('#todo-list li [data-field="title"]').first()).toHaveText('ExportMe');
  });
});
