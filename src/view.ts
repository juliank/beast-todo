import { isOverdue } from './util.js';
import type { Todo } from './types.d.ts';
import type { Elements } from './dom.js';

export function render({ elements, opts }: { elements: Elements; opts: { todos: Todo[]; pageSize: number; currentPage: number; currentFilter?: string; groupCompletedLast?: boolean; }; }) {
  const { todos, pageSize, currentPage } = opts;
  const list = elements.list!;
  list.innerHTML='';
  const totalItems = todos.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const page = Math.min(currentPage, totalPages);
  const sliceStart = (page-1)*pageSize;
  const pageItems = todos.slice(sliceStart, sliceStart + pageSize);
  if (elements.empty) elements.empty.hidden = totalItems !== 0;
  for (const todo of pageItems){
    const li = elements.template!.content.firstElementChild!.cloneNode(true) as HTMLElement;
    (li as any).dataset.id = todo.id;
    if (todo.completed) li.classList.add('completed');
    (li.querySelector('.toggle') as HTMLInputElement).checked = !!todo.completed;
    const titleEl = li.querySelector('[data-field="title"]') as HTMLElement;
    titleEl.textContent = todo.title;
    const descEl = li.querySelector('[data-field="description"]') as HTMLElement;
    descEl.textContent = todo.description; if (descEl) descEl.hidden = !todo.description;
    const createdEl = li.querySelector('[data-field="created"]') as HTMLElement | null;
    if (createdEl){ createdEl.textContent = new Date(todo.createdAt).toLocaleString([], { dateStyle:'short', timeStyle:'short'}); }
    const dueEl = li.querySelector('[data-field="due"]') as HTMLElement | null;
    if (dueEl){ if (todo.due){ dueEl.textContent = 'Due '+ new Date(todo.due+'T00:00:00').toLocaleDateString(); dueEl.classList.toggle('overdue', isOverdue(todo)); } else dueEl.textContent=''; }
    list.appendChild(li);
  }
  return { totalItems, totalPages, pageItemsCount: pageItems.length, page };
}