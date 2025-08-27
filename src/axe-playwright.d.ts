declare module '@axe-core/playwright' {
  import type { Page, Locator } from '@playwright/test';
  export interface AxeResults {}
  export async function injectAxe(page: Page): Promise<void>;
  export async function checkA11y(page: Page, selector?: string | Locator, options?: any): Promise<AxeResults>;
  export async function configureAxe(page: Page, config: any): Promise<void>;
}
