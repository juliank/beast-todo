// Deprecated legacy JS version of state manager. See src/state.ts for active implementation.

import { ACTION, HISTORY_LIMIT } from './constants.js';
import { saveTodos } from './storage.js';
import { uuidv4 } from './util.js';

export class State {
  constructor(initial=[]) {
    this.todos = initial;
    this.history = [];
  }
  /** Push an entry onto the undo history (capped) */
  pushHistory(entry) {
    this.history.push(entry);
    if (this.history.length > HISTORY_LIMIT) this.history.shift();
  }
  /** Create a new todo (added to top) */
  add({ title, description='', due=null }) {
    const now = Date.now();
    const todo = { id: uuidv4(), title, description, completed:false, createdAt: now, updatedAt: now, due };
    this.todos.unshift(todo);
    this.pushHistory({ type: ACTION.ADD, id: todo.id });
    saveTodos(this.todos);
    return todo;
  }
  /** Apply partial update to a todo if something actually changed */
  update(id, patch) {
    const idx = this.todos.findIndex(t => t.id === id);
    if (idx === -1) return;
    const prev = { ...this.todos[idx] };
    const next = { ...prev, ...patch };
    const changed = Object.keys(patch).some(k => next[k] !== prev[k]);
    if (!changed) return;
    this.todos[idx] = { ...next, updatedAt: Date.now() };
    this.pushHistory({ type: ACTION.UPDATE, before: prev, after: { ...this.todos[idx] } });
    saveTodos(this.todos);
  }
  /** Remove a todo by id */
  remove(id) {
    const idx = this.todos.findIndex(t => t.id === id);
    if (idx === -1) return;
    const [removed] = this.todos.splice(idx,1);
    this.pushHistory({ type: ACTION.DELETE, todo: removed, index: idx });
    saveTodos(this.todos);
  }
  /** Reorder by moving item from one index to another (records full order snapshot) */
  reorder(fromIndex, toIndex) {
    if (toIndex < 0 || toIndex >= this.todos.length || fromIndex===toIndex) return;
    const prevOrder = this.todos.map(t=>t.id);
    const [item] = this.todos.splice(fromIndex,1);
    this.todos.splice(toIndex,0,item);
    this.pushHistory({ type: ACTION.REORDER, prevOrder, nextOrder: this.todos.map(t=>t.id) });
    saveTodos(this.todos);
  }
  /** Remove all completed todos (history keeps full previous list) */
  clearCompleted() {
    const prev = this.todos.slice();
    this.todos = this.todos.filter(t => !t.completed);
    this.pushHistory({ type: ACTION.CLEAR_COMPLETED, prev });
    saveTodos(this.todos);
  }
  /** Replace entire list (import, initial reorder, etc.) */
  replaceAll(newTodos, historyType=ACTION.IMPORT) {
    const prev = this.todos.slice();
    this.todos = newTodos;
    this.pushHistory({ type: historyType, prev });
    saveTodos(this.todos);
  }
  /** Sort by due date (earliest first, then creation) */
  sortDue() {
    const prev = this.todos.slice();
    this.todos.sort((a,b)=>{
      if (!a.due && !b.due) return a.createdAt - b.createdAt;
      if (!a.due) return 1; if (!b.due) return -1;
      if (a.due === b.due) return a.createdAt - b.createdAt;
      return a.due.localeCompare(b.due);
    });
    this.pushHistory({ type: ACTION.SORT_DUE, prev });
    saveTodos(this.todos);
  }
  /** Undo last mutation; returns summary describing whether a change occurred */
  undo() {
    const action = this.history.pop();
    if (!action) return { changed:false };
    switch(action.type){
      case ACTION.ADD: {
        const idx = this.todos.findIndex(t => t.id === action.id);
        if (idx!==-1) this.todos.splice(idx,1);
        saveTodos(this.todos); return { changed:true, info:'Undid add' };
      }
      case ACTION.DELETE: {
        this.todos.splice(action.index,0,action.todo);
        saveTodos(this.todos); return { changed:true, info:'Undid delete' };
      }
      case ACTION.UPDATE: {
        const idx = this.todos.findIndex(t=>t.id===action.after.id);
        if (idx!==-1) this.todos[idx]=action.before;
        saveTodos(this.todos); return { changed:true, info:'Undid edit' };
      }
      case ACTION.REORDER: {
        if (Array.isArray(action.prevOrder)) {
          const map = new Map(this.todos.map(t=>[t.id,t]));
          const restored=[]; for(const id of action.prevOrder){ if(map.has(id)){ restored.push(map.get(id)); map.delete(id);} }
          for(const remaining of map.values()) restored.push(remaining);
          this.todos=restored; saveTodos(this.todos); return { changed:true, info:'Undid reorder' };
        }
        break;
      }
      case ACTION.CLEAR_COMPLETED: {
        this.todos = action.prev; saveTodos(this.todos); return { changed:true, info:'Undid clear completed' };
      }
      case ACTION.IMPORT:
      case ACTION.SORT_DUE:
      case ACTION.INITIAL_REORDER: {
        this.todos = action.prev; saveTodos(this.todos); return { changed:true, info:'Undid list change' };
      }
    }
    return { changed:false };
  }
}
