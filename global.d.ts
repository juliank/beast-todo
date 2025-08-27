// Global ambient declarations
declare module '@axe-core/playwright' {
  import type { Page, Locator } from '@playwright/test';
  export interface AxeResults { violations?: any[] }
  export function injectAxe(page: Page): Promise<void>;
  export function checkA11y(page: Page, selector?: string | Locator, options?: any): Promise<AxeResults>;
  export function configureAxe(page: Page, config: any): Promise<void>;
}
