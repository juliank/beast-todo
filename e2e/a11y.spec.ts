import { test, expect } from '@playwright/test';
import { injectAxe, checkA11y, configureAxe } from '@axe-core/playwright';

// Basic accessibility scan plus focused interaction flows
// Skips color-contrast (often noisy without brand colors finalized)
const axeConfig = {
  rules: {
    'color-contrast': { enabled: false },
  },
};

test.describe('Accessibility', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await injectAxe(page);
    await configureAxe(page, axeConfig);
  });

  test('initial load has no critical a11y violations', async ({ page }) => {
    await checkA11y(page, undefined, {
      detailedReport: true,
      detailedReportOptions: { html: true },
      axeOptions: axeConfig,
      includedImpacts: ['critical', 'serious'],
    });
  });

  test('adding, editing, completing, and pagination retain a11y', async ({ page }) => {
    const add = async (title: string) => {
      await page.fill('#title', title);
      await page.click('#add-btn');
    };
    for (let i = 1; i <= 8; i++) {
      await add(`Task ${i}`);
    }
    await checkA11y(page, undefined, { includedImpacts: ['critical', 'serious'], axeOptions: axeConfig });

    // Edit Task 1
    await page.click('li.todo-item:has-text("Task 1") button.edit');
    await page.fill('li.todo-item:has-text("Task 1") .edit-title', 'Task 1 updated');
    await page.click('li.todo-item:has-text("Task 1") button.save');

    // Focus should return to edit button
    const activeId = await page.evaluate(() => (document.activeElement as HTMLElement)?.className || '');
    expect(activeId).toContain('edit');

    // Complete Task 2
    await page.click('li.todo-item:has-text("Task 2") input.toggle');

    // Navigate pagination if present
    if (await page.isVisible('#pagination:not([hidden])')) {
      const nextDisabled = await page.getAttribute('#page-next', 'disabled');
      if (!nextDisabled) await page.click('#page-next');
    }

    await checkA11y(page, undefined, { includedImpacts: ['critical', 'serious'], axeOptions: axeConfig });
  });

  test('theme toggle and undo maintain a11y', async ({ page }) => {
    await page.fill('#title', 'Themed Task');
    await page.click('#add-btn');
    await page.click('#theme-toggle');
    await page.click('#theme-toggle');
    // Undo shortcut
    await page.keyboard.press('Control+Z');
    await checkA11y(page, undefined, { includedImpacts: ['critical', 'serious'], axeOptions: axeConfig });
  });
});
