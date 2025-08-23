import { ACTION, HISTORY_LIMIT } from './constants.js';
import { saveTodos } from './storage.js';
import { uuidv4 } from './util.js';
import type { Todo, HistoryEntry } from './types.d.ts';

export class State {
  todos: Todo[];
  history: HistoryEntry[];
  constructor(initial: Todo[] = []) {
    this.todos = initial;
    this.history = [];
  }
  pushHistory(entry: HistoryEntry) {
    this.history.push(entry);
    if (this.history.length > HISTORY_LIMIT) this.history.shift();
  }
  add({ title, description = '', due = null }: { title: string; description?: string; due?: string | null; }): Todo {
    const now = Date.now();
    const todo: Todo = { id: uuidv4(), title, description, completed: false, createdAt: now, updatedAt: now, due };
    this.todos.unshift(todo);
    this.pushHistory({ type: ACTION.ADD, id: todo.id } as any);
    void saveTodos(this.todos);
    return todo;
  }
  update(id: string, patch: Partial<Omit<Todo,'id'>>): void {
    const idx = this.todos.findIndex(t => t.id === id);
    if (idx === -1) return;
    const prev = { ...this.todos[idx] } as Todo;
    const next = { ...prev, ...patch } as Todo;
    const changed = Object.keys(patch).some(k => (next as any)[k] !== (prev as any)[k]);
    if (!changed) return;
    this.todos[idx] = { ...next, updatedAt: Date.now() };
    this.pushHistory({ type: ACTION.UPDATE, before: prev, after: { ...this.todos[idx] } } as any);
    void saveTodos(this.todos);
  }
  remove(id: string): void {
    const idx = this.todos.findIndex(t => t.id === id);
    if (idx === -1) return;
    const [removed] = this.todos.splice(idx,1);
    this.pushHistory({ type: ACTION.DELETE, todo: removed, index: idx } as any);
    void saveTodos(this.todos);
  }
  reorder(fromIndex: number, toIndex: number): void {
    if (toIndex < 0 || toIndex >= this.todos.length || fromIndex === toIndex) return;
    const prevOrder = this.todos.map(t=>t.id);
    const [item] = this.todos.splice(fromIndex,1);
    this.todos.splice(toIndex,0,item);
    this.pushHistory({ type: ACTION.REORDER, prevOrder, nextOrder: this.todos.map(t=>t.id) } as any);
    void saveTodos(this.todos);
  }
  clearCompleted(): void {
    const prev = this.todos.slice();
    this.todos = this.todos.filter(t => !t.completed);
    this.pushHistory({ type: ACTION.CLEAR_COMPLETED, prev } as any);
    void saveTodos(this.todos);
  }
  replaceAll(newTodos: Todo[], historyType: typeof ACTION[keyof typeof ACTION] = ACTION.IMPORT): void {
    const prev = this.todos.slice();
    this.todos = newTodos;
    this.pushHistory({ type: historyType, prev } as any);
    void saveTodos(this.todos);
  }
  sortDue(): void {
    const prev = this.todos.slice();
    this.todos.sort((a,b)=>{
      if (!a.due && !b.due) return a.createdAt - b.createdAt;
      if (!a.due) return 1; if (!b.due) return -1;
      if (a.due === b.due) return a.createdAt - b.createdAt;
      return a.due.localeCompare(b.due);
    });
    this.pushHistory({ type: ACTION.SORT_DUE, prev } as any);
    void saveTodos(this.todos);
  }
  undo(): { changed: boolean; info?: string } {
    const action = this.history.pop();
    if (!action) return { changed:false };
    switch(action.type){
      case ACTION.ADD: {
        const idx = this.todos.findIndex(t => t.id === (action as any).id);
        if (idx!==-1) this.todos.splice(idx,1);
        void saveTodos(this.todos); return { changed:true, info:'Undid add' };
      }
      case ACTION.DELETE: {
        const a = action as any; this.todos.splice(a.index,0,a.todo);
        void saveTodos(this.todos); return { changed:true, info:'Undid delete' };
      }
      case ACTION.UPDATE: {
        const a = action as any; const idx = this.todos.findIndex(t=>t.id===a.after.id);
        if (idx!==-1) this.todos[idx]=a.before;
        void saveTodos(this.todos); return { changed:true, info:'Undid edit' };
      }
      case ACTION.REORDER: {
        const a = action as any;
        if (Array.isArray(a.prevOrder)) {
          const map = new Map(this.todos.map(t=>[t.id,t]));
            const restored: Todo[] = [];
            for(const id of a.prevOrder){ if(map.has(id)){ restored.push(map.get(id)!); map.delete(id);} }
            for(const remaining of map.values()) restored.push(remaining);
            this.todos = restored; void saveTodos(this.todos); return { changed:true, info:'Undid reorder' };
        }
        break;
      }
      case ACTION.CLEAR_COMPLETED: {
        const a = action as any; this.todos = a.prev; void saveTodos(this.todos); return { changed:true, info:'Undid clear completed' };
      }
      case ACTION.IMPORT:
      case ACTION.SORT_DUE:
      case ACTION.INITIAL_REORDER: {
        const a = action as any; this.todos = a.prev; void saveTodos(this.todos); return { changed:true, info:'Undid list change' };
      }
    }
    return { changed:false };
  }
}
