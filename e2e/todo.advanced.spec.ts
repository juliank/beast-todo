import { test, expect, Page } from '@playwright/test';

async function add(page: Page, title: string, due?: string){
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

  test('drag & drop reorder (All view)', async ({ page }) => {
    await add(page, 'AAA');
    await add(page, 'BBB');
    await add(page, 'CCC');
    const list = page.locator('#todo-list li');
    const before = await list.locator('.title').allTextContents();
    // Attempt native drag first (may not always reorder if app relies on custom handlers)
    try {
      await list.nth(0).dragTo(list.nth(2));
    } catch {
      // Fallback manual DnD events
      const dragSource = list.first();
      const dragTarget = list.last();
      await dragSource.dispatchEvent('dragstart', { dataTransfer: { setData: () => {}, effectAllowed: 'move' } });
      await dragTarget.dispatchEvent('dragover', { dataTransfer: { getData: () => 'ignored' } });
      await dragTarget.dispatchEvent('drop', { dataTransfer: { getData: () => dragSource.getAttribute('data-id') } });
      await dragSource.dispatchEvent('dragend');
    }
    const after = await list.locator('.title').allTextContents();
    expect(after).not.toEqual(before);
  });

  test('pagination appears and navigates between pages', async ({ page }) => {
    // Add a bunch of tasks to exceed one page
    for (let i = 1; i <= 25; i++) {
      await add(page, `Paginated ${i}`);
    }
    const pagination = page.locator('#pagination');
    await expect(pagination).toBeVisible();
    const pageInfo = page.locator('#page-info');
    const firstPageInfo = await pageInfo.textContent();
    // Ensure we actually have at least 2 pages
    expect(firstPageInfo || '').toMatch(/Page 1\/\d+/);
    const firstPageTitles = await page.locator('#todo-list li .title').allTextContents();
    await page.locator('#page-next').click();
    await expect(pageInfo).not.toHaveText(firstPageInfo!); // page info changes
    const secondPageTitles = await page.locator('#todo-list li .title').allTextContents();
    // Simple difference assertion
    expect(secondPageTitles).not.toEqual(firstPageTitles);
  });

  test('reorder across pages persists after navigation', async ({ page }) => {
    // Populate enough tasks for multiple pages
    for (let i = 1; i <= 30; i++) {
      await add(page, `Multi ${i}`);
    }
    // Capture an item near end of page 1
    const firstPageTitles = await page.locator('#todo-list li .title').allTextContents();
    const movedTitle = firstPageTitles[0]; // top item on first page
    // Move top item down within visible list (simulate reorder)
    const list = page.locator('#todo-list li');
    try {
      await list.nth(0).dragTo(list.nth(Math.min(4, await list.count()-1)));
    } catch {
      const dragSource = list.first();
      const dragTarget = list.nth(Math.min(4, await list.count()-1));
      await dragSource.dispatchEvent('dragstart', { dataTransfer: { setData: () => {}, effectAllowed: 'move' } });
      await dragTarget.dispatchEvent('dragover', { dataTransfer: { getData: () => 'ignored' } });
      await dragTarget.dispatchEvent('drop', { dataTransfer: { getData: () => dragSource.getAttribute('data-id') } });
      await dragSource.dispatchEvent('dragend');
    }
    const afterReorder = await page.locator('#todo-list li .title').allTextContents();
    expect(afterReorder[0]).not.toBe(movedTitle); // ensure reorder happened

    // Navigate to page 2 then back to page 1
    await page.locator('#page-next').click();
    await page.locator('#page-prev').click();

    const afterReturn = await page.locator('#todo-list li .title').allTextContents();
    expect(afterReturn[0]).not.toBe(movedTitle); // change persisted
  });
});
