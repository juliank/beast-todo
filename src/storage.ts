import localforage from 'localforage';
import { STORAGE_KEY } from './constants.js';
import type { Todo } from './types.d.ts';

localforage.config({ name: 'beast-todo', storeName: 'todos' });

export async function loadTodos(): Promise<Todo[]> {
  try {
    const val = await localforage.getItem<Todo[]>(STORAGE_KEY);
    if (Array.isArray(val)) return val;
  } catch (e) { /* fallback to localStorage below */ }
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch { return []; }
}

export async function saveTodos(todos: Todo[]): Promise<void> {
  try { await localforage.setItem(STORAGE_KEY, todos); } catch { /* ignore */ }
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(todos)); } catch { /* ignore */ }
}
