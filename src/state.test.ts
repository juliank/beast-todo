import { describe, it, expect } from 'vitest';
import { State } from './state.js';

describe('State basics', () => {
  it('add and undo', () => {
    const s = new State([]);
    s.add({ title: 'A', description:'', due:null });
    expect(s.todos.length).toBe(1);
    s.undo();
    expect(s.todos.length).toBe(0);
  });
  it('update undo', () => {
    const s = new State([]);
    const t = s.add({ title: 'A' });
    s.update(t.id, { title: 'B' });
    expect(s.todos[0].title).toBe('B');
    s.undo();
    expect(s.todos[0].title).toBe('A');
  });
  it('reorder undo', () => {
    const s = new State([]);
    s.add({ title:'A' });
    s.add({ title:'B' });
    s.reorder(1,0);
    expect(s.todos[0].title).toBe('A');
    s.undo();
    expect(s.todos[0].title).toBe('B');
  });
  it('clearCompleted undo', () => {
    const s = new State([]);
    const a = s.add({ title:'A' });
    s.update(a.id,{ completed:true });
    s.clearCompleted();
    expect(s.todos.length).toBe(0);
    s.undo();
    expect(s.todos.length).toBe(1);
  });
  it('sortDue undo', () => {
    const s = new State([]);
    s.add({ title:'Later', due:'2099-12-01' });
    s.add({ title:'Soon', due:'2030-01-01' });
    s.sortDue();
    expect(s.todos[0].title).toBe('Soon');
    s.undo();
    expect(s.todos.some(t=>t.title==='Later')).toBe(true);
  });
  it('import replace undo', () => {
    const s = new State([]);
    s.add({ title:'Old' });
    s.replaceAll([{ id:'x', title:'New', description:'', completed:false, createdAt:Date.now(), updatedAt:Date.now(), due:null } as any]);
    expect(s.todos.length).toBe(1);
    s.undo();
    expect(s.todos.some(t=>t.title==='Old')).toBe(true);
  });
});