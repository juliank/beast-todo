import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

// Utility to run an axe scan limited to serious/critical impacts, with color-contrast disabled
interface AxeViolation {
  id: string;
  impact?: string;
  nodes?: any[];
}
async function expectNoSeriousViolations(page: any, contextDescription: string) {
  const Builder: any = AxeBuilder as any;
  const results = await new Builder({ page })
    .disableRules(['color-contrast'])
    .include('body')
    .analyze();
  const serious = (results.violations as AxeViolation[]).filter((v) =>
    ['serious', 'critical'].includes(v.impact || '')
  );
  if (serious.length) {
    console.error(
      `A11y violations (${contextDescription}):`,
      serious.map((v: AxeViolation) => ({ id: v.id, impact: v.impact, nodes: v.nodes?.length }))
    );
  }
  expect(
    serious,
    `${contextDescription} should have no serious/critical a11y violations`
  ).toHaveLength(0);
}

test.describe('Accessibility', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
  });

  test('initial load has no critical/serious a11y violations', async ({ page }) => {
    await expectNoSeriousViolations(page, 'initial load');
  });

  test('adding, editing, completing, and pagination retain a11y', async ({ page }) => {
    const add = async (title: string) => {
      await page.fill('#title', title);
      await page.click('#add-btn');
    };
    for (let i = 1; i <= 8; i++) {
      await add(`Task ${i}`);
    }
    await expectNoSeriousViolations(page, 'after adding tasks');

    // Edit Task 1
    await page.click('li.todo-item:has-text("Task 1") button.edit');
    await page.fill('li.todo-item:has-text("Task 1") .edit-title', 'Task 1 updated');
    await page.click('li.todo-item:has-text("Task 1") button.save');

    // Focus should return to edit button
    const activeId = await page.evaluate(
      () => (document.activeElement as HTMLElement)?.className || ''
    );
    expect(activeId).toContain('edit');

    // Complete Task 2
    await page.click('li.todo-item:has-text("Task 2") input.toggle');

    // Navigate pagination if present
    if (await page.isVisible('#pagination:not([hidden])')) {
      const nextDisabled = await page.getAttribute('#page-next', 'disabled');
      if (!nextDisabled) await page.click('#page-next');
    }

    await expectNoSeriousViolations(page, 'after edits + pagination');
  });

  test('theme toggle and undo maintain a11y', async ({ page }) => {
    await page.fill('#title', 'Themed Task');
    await page.click('#add-btn');
    await page.click('#theme-toggle');
    await page.click('#theme-toggle');
    // Undo shortcut
    await page.keyboard.press('Control+Z');
    await expectNoSeriousViolations(page, 'after theme toggle + undo');
  });
});
