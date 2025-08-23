/* Basic DOM integration tests using jsdom-like minimal emulation via JSDOM if available */
import { State } from '../state.js';
import { normalizeImported } from '../import-normalize.js';

function assert(c,m){ if(!c) throw new Error(m||'Assertion failed'); }

// Very lightweight DOM shim if running without jsdom (we won't install deps). We'll skip tests if missing.
const hasDocument = typeof document !== 'undefined' && document.createElement;

export function runDomTests(){
  if(!hasDocument){ return 'DOM environment not present (skipped)'; }
  // Basic structure expectations
  const list = document.getElementById('todo-list');
  assert(list, 'todo-list missing');
  const form = document.getElementById('todo-form');
  assert(form, 'form missing');
  // Simulate adding via State then rendering through view.render
  // We'll import render dynamically to avoid circular timing.
  return import('../view.js').then(mod => {
    const { render } = mod;
    const state = new State([]);
    state.add({ title:'Task 1' });
    const elements = { list, empty: document.getElementById('empty-message'), template: document.getElementById('todo-item-template') };
    render({ elements, opts: { todos: state.todos, pageSize:10, currentPage:1 } });
    assert(list.children.length === 1, 'List did not render item');
    return 'DOM tests passed';
  });
}
