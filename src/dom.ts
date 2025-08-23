export interface Elements {
  form: HTMLFormElement | null;
  title: HTMLInputElement | null;
  description: HTMLTextAreaElement | null;
  due: HTMLInputElement | null;
  list: HTMLElement | null;
  empty: HTMLElement | null;
  count: HTMLElement | null;
  template: HTMLTemplateElement | null;
  clearCompleted: HTMLButtonElement | null;
  exportBtn: HTMLButtonElement | null;
  importBtn: HTMLButtonElement | null;
  importFile: HTMLInputElement | null;
  status: HTMLElement | null;
  undoBtn: HTMLButtonElement | null;
  themeToggle: HTMLButtonElement | null;
  sortDue: HTMLButtonElement | null;
  pagination: HTMLElement | null;
  pagePrev: HTMLButtonElement | null;
  pageNext: HTMLButtonElement | null;
  pageInfo: HTMLElement | null;
  filterRadios: NodeListOf<HTMLInputElement>;
}
export function collectElements(): Elements {
  const q = <T extends HTMLElement>(id: string) => document.getElementById(id) as T | null;
  return {
    form: q('todo-form') as HTMLFormElement | null,
    title: q('title') as HTMLInputElement | null,
    description: q('description') as HTMLTextAreaElement | null,
    due: q('due') as HTMLInputElement | null,
    list: q('todo-list'),
    empty: q('empty-message'),
    count: q('count'),
    template: q('todo-item-template') as HTMLTemplateElement | null,
    clearCompleted: q('clear-completed') as HTMLButtonElement | null,
    exportBtn: q('export-json') as HTMLButtonElement | null,
    importBtn: q('import-json') as HTMLButtonElement | null,
    importFile: q('import-file') as HTMLInputElement | null,
    status: q('status'),
    undoBtn: q('undo-btn') as HTMLButtonElement | null,
    themeToggle: q('theme-toggle') as HTMLButtonElement | null,
    sortDue: q('sort-due') as HTMLButtonElement | null,
    pagination: q('pagination'),
    pagePrev: q('page-prev') as HTMLButtonElement | null,
    pageNext: q('page-next') as HTMLButtonElement | null,
    pageInfo: q('page-info'),
    filterRadios: document.querySelectorAll('input[name="filter"]') as NodeListOf<HTMLInputElement>
  };
}