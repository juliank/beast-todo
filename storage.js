// Deprecated legacy JS storage module. See src/storage.ts.

import { STORAGE_KEY } from './constants.js';

export function loadTodos() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch { /* ignore parse error */ return []; }
}
export function saveTodos(todos) {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(todos)); } catch { /* ignore */ }
}
