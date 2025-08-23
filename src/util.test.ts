import { describe, it, expect } from 'vitest';
import { isValidDateString } from './util.js';

describe('util date validation', () => {
  it('accepts valid', () => { expect(isValidDateString('2025-01-31')).toBe(true); });
  it('rejects invalid month', () => { expect(isValidDateString('2025-13-01')).toBe(false); });
  it('rejects junk', () => { expect(isValidDateString('not-a-date')).toBe(false); });
});