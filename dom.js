// Deprecated legacy JS DOM helpers. See src/dom.ts.

// DOM utilities: single responsibility for querying and returning required elements
export function collectElements(){
  const q = id => document.getElementById(id);
  return {
    form: q('todo-form'),
    title: q('title'),
    description: q('description'),
    due: q('due'),
    list: q('todo-list'),
    empty: q('empty-message'),
    count: q('count'),
    template: q('todo-item-template'),
    clearCompleted: q('clear-completed'),
    exportBtn: q('export-json'),
    importBtn: q('import-json'),
    importFile: q('import-file'),
    status: q('status'),
    undoBtn: q('undo-btn'),
    themeToggle: q('theme-toggle'),
    sortDue: q('sort-due'),
    pagination: q('pagination'),
    pagePrev: q('page-prev'),
    pageNext: q('page-next'),
    pageInfo: q('page-info'),
    filterRadios: document.querySelectorAll('input[name="filter"]')
  };
}