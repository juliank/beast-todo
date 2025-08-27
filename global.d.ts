// Global ambient declarations
declare module '@axe-core/playwright' {
  import type { Page } from '@playwright/test';
  interface AxeNodeResult {
    html?: string;
    target?: string[];
  }
  interface AxeViolation {
    id: string;
    impact?: string;
    description?: string;
    help?: string;
    nodes: AxeNodeResult[];
  }
  interface AxeAnalyzeResult {
    violations: AxeViolation[];
  }
  class AxeBuilder {
    constructor(opts: { page: Page });
    disableRules(rules: string[]): this;
    include(selector: string): this;
    analyze(): Promise<AxeAnalyzeResult>;
  }
  export default AxeBuilder;
}
