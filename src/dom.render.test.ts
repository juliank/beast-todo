import { describe, it, expect, beforeEach } from 'vitest';
import { render } from './view.js';
import { State } from './state.js';
import { collectElements } from './dom.js';

function setupDom(){
  document.body.innerHTML = `
  <ul id="todo-list"></ul>
  <div id="empty-message"></div>
  <template id="todo-item-template"><li class="todo-item"><input class="toggle" type="checkbox" /><span data-field="title"></span><span data-field="description"></span><span data-field="created"></span><span data-field="due"></span><form class="edit-form" hidden></form><div class="view-mode"></div></li></template>`;
}

describe('DOM render', () => {
  beforeEach(setupDom);
  it('renders added item', () => {
    const state = new State([]);
    state.add({ title: 'Task 1' });
    const elements = collectElements();
    const meta = render({ elements, opts: { todos: state.todos, pageSize:10, currentPage:1 } });
    expect(meta.pageItemsCount).toBe(1);
    const list = document.getElementById('todo-list')!;
    expect(list.children.length).toBe(1);
  });
});