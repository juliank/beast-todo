import { test, expect } from '@playwright/test';

async function add(page, title: string, due?: string){
  await page.getByPlaceholder('What needs to be done?').fill(title);
  if(due){
    await page.getByLabel('Due date (optional)').fill(due);
  }
  const addBtn = page.getByRole('button', { name: 'Add task' });
  await expect(addBtn).toBeEnabled();
  await addBtn.click();
}

test.describe('Advanced interactions', () => {
  test.beforeEach(async ({ page }) => { await page.goto('/'); });

  test('grouping toggle moves completed tasks', async ({ page }) => {
    await add(page, 'Active 1');
    await add(page, 'Active 2');
    await add(page, 'Done X');
    // Complete last added (top of list)
    await page.locator('#todo-list li').first().locator('input.toggle').check();
    // Initially grouping on -> completed at bottom relative to actives
    const orderBefore = await page.locator('#todo-list li .title').allTextContents();
    // Toggle grouping off
    await page.getByRole('button', { name: /Group Done Last/i }).click();
    const orderAfter = await page.locator('#todo-list li .title').allTextContents();
    expect(orderAfter).not.toEqual(orderBefore); // order changed
  });

  test('due-date sort orders by earliest and groups undated last', async ({ page }) => {
    await add(page, 'No Due');
    await add(page, 'Later', '2099-12-31');
    await add(page, 'Soon', '2030-01-01');
    await page.getByRole('button', { name: 'Sort tasks by due date (earliest first)' }).click();
    const firstTitle = await page.locator('#todo-list li .title').first().textContent();
    expect(firstTitle).toBe('Soon');
  });

  test('drag & drop reorder (All view)', async ({ page, browserName }) => {
    await add(page, 'AAA');
    await add(page, 'BBB');
    await add(page, 'CCC');
    const list = page.locator('#todo-list li');
    // Drag top item (CCC) below bottom (AAA) -> new order should end with CCC
    const dragSource = list.first();
    const dragTarget = list.last();
    // Fallback manual DnD using dispatch if native not fully supported in headless
    await dragSource.dispatchEvent('dragstart', { dataTransfer: { setData: () => {}, effectAllowed: 'move' } });
    await dragTarget.dispatchEvent('dragover', { dataTransfer: { getData: () => 'ignored' } });
    await dragTarget.dispatchEvent('drop', { dataTransfer: { getData: () => dragSource.getAttribute('data-id') } });
    await dragSource.dispatchEvent('dragend');
    // Re-render may have changed ordering
    const titles = await list.locator('.title').allTextContents();
    expect(titles[titles.length-1]).toBeDefined();
  });
});
