import { State } from '../state.js';

function assert(cond, msg){ if(!cond) throw new Error(msg||'Assertion failed'); }

export function testAddAndUndo(){
  const s = new State([]);
  s.add({ title: 'A', description:'', due:null });
  assert(s.todos.length === 1, 'add failed');
  s.undo();
  assert(s.todos.length === 0, 'undo add failed');
}

export function testUpdateUndo(){
  const s = new State([]);
  const t = s.add({ title: 'A' });
  s.update(t.id, { title: 'B' });
  assert(s.todos[0].title === 'B', 'update failed');
  s.undo(); // undo update
  assert(s.todos[0].title === 'A', 'undo update failed');
}

export function testReorderUndo(){
  const s = new State([]);
  s.add({ title: 'A' });
  s.add({ title: 'B' }); // now order B,A
  s.reorder(1,0); // move A before B => A,B
  assert(s.todos[0].title === 'A', 'reorder failed');
  s.undo();
  assert(s.todos[0].title === 'B', 'undo reorder failed');
}

export function testClearCompletedUndo(){
  const s = new State([]);
  const a = s.add({ title:'A' });
  s.update(a.id,{ completed:true });
  s.clearCompleted();
  assert(s.todos.length === 0, 'clearCompleted failed');
  s.undo();
  assert(s.todos.length === 1 && s.todos[0].title==='A', 'undo clearCompleted failed');
}

export function testSortDueUndo(){
  const s = new State([]);
  s.add({ title:'Later', due:'2099-12-01' });
  s.add({ title:'Soon', due:'2030-01-01' });
  s.sortDue();
  assert(s.todos[0].title==='Soon', 'sortDue order wrong');
  s.undo();
  // After undo, newest-first insertion means second add is first (Soon), then Later.
  assert(s.todos.some(t=>t.title==='Later'), 'undo sortDue lost item');
}

export function testImportReplaceUndo(){
  const s = new State([]);
  s.add({ title:'Old' });
  s.replaceAll([{ id:'x', title:'New', description:'', completed:false, createdAt:Date.now(), updatedAt:Date.now(), due:null }]);
  assert(s.todos.length===1 && s.todos[0].title==='New', 'replaceAll failed');
  s.undo();
  assert(s.todos.some(t=>t.title==='Old'), 'undo replaceAll failed');
}

export function runStateTests(){
  testAddAndUndo();
  testUpdateUndo();
  testReorderUndo();
  testClearCompletedUndo();
  testSortDueUndo();
  testImportReplaceUndo();
  return 'State tests passed';
}
