// Deprecated legacy JS view module. See src/view.ts.

import { isOverdue } from './util.js';

// Returns the template element (kept for potential future extension)
export function buildItemTemplate(doc){ return doc.getElementById('todo-item-template'); }

export function render({ elements, opts }) {
  const { todos, pageSize, currentPage } = opts; // state not needed here
  const list = elements.list;
  list.innerHTML='';
  const totalItems = todos.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const page = Math.min(currentPage, totalPages);
  const sliceStart = (page-1)*pageSize;
  const pageItems = todos.slice(sliceStart, sliceStart + pageSize);
  elements.empty.hidden = totalItems !== 0;
  for (const todo of pageItems){
    const li = elements.template.content.firstElementChild.cloneNode(true);
    li.dataset.id = todo.id;
    if (todo.completed) li.classList.add('completed');
    li.querySelector('.toggle').checked = !!todo.completed;
    const titleEl = li.querySelector('[data-field="title"]');
    titleEl.textContent = todo.title;
    const descEl = li.querySelector('[data-field="description"]');
    descEl.textContent = todo.description; descEl.hidden = !todo.description;
    const createdEl = li.querySelector('[data-field="created"]');
    if (createdEl){ createdEl.textContent = new Date(todo.createdAt).toLocaleString([], { dateStyle:'short', timeStyle:'short'}); }
    const dueEl = li.querySelector('[data-field="due"]');
    if (dueEl){ if (todo.due){ dueEl.textContent = 'Due '+ new Date(todo.due+'T00:00:00').toLocaleDateString(); dueEl.classList.toggle('overdue', isOverdue(todo)); } else dueEl.textContent=''; }
    list.appendChild(li);
  }
  return { totalItems, totalPages, pageItemsCount: pageItems.length, page };
}
