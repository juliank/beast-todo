import { describe, it, expect } from 'vitest';
import { normalizeImported } from './import-normalize.js';

describe('normalize import', () => {
  it('normalizes and dedupes', () => {
    const raw = JSON.stringify([
      { title:'A', id:'dup', createdAt: 1, updatedAt:1, due:'2030-01-01' },
      { title:'B', id:'dup', due:'invalid-date' },
      { notTitle:'skip' }
    ]);
    const out = normalizeImported(raw);
    expect(out.length).toBe(2);
    expect(out[0].id).not.toBe(out[1].id);
    expect(out[0].title).toBe('A');
    const b = out.find(t=>t.title==='B');
    expect(b!.due).toBeNull();
  });
});