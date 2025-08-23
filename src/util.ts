export function uuidv4(): string {
  if (typeof window !== 'undefined' && (window as any).crypto && (crypto as any).randomUUID) return (crypto as any).randomUUID();
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g,c=>{
    const r = Math.random()*16|0;
    const v = c==='x'?r:(r&0x3|0x8);
    return v.toString(16);
  });
}

export function isValidDateString(d: unknown): d is string {
  return typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d) && !isNaN(new Date(d+'T00:00:00Z').getTime());
}

import type { Todo } from './types.d.ts';
export function isOverdue(todo: Todo): boolean {
  if (!todo.due || todo.completed) return false;
  const due = new Date(todo.due+'T00:00:00Z');
  const today = new Date();
  const todayUTC = Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate());
  const dueUTC = Date.UTC(due.getUTCFullYear(), due.getUTCMonth(), due.getUTCDate());
  return dueUTC < todayUTC;
}