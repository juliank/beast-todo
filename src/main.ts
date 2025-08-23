import { THEME_KEY, GROUP_KEY, ACTION, LAYOUT } from './constants.js';
import { loadTodos } from './storage.js';
import { loadBooleanPref, saveBooleanPref, loadPref, savePref } from './prefs.js';
import { State } from './state.js';
import { normalizeImported } from './import-normalize.js';
import { render } from './view.js';
import { collectElements, type Elements } from './dom.js';
import type { Todo } from './types.d.ts';

let stateManager: State;
let currentFilter: 'all' | 'active' | 'completed' = 'all';
let groupCompletedLast = true;
let currentPage = 1;
let pageSize = 10;
let lastViewportH = (typeof window !== 'undefined') ? window.innerHeight : 0;
let cachedSampleHeight: number | null = null;
let totalPages = 1;
let els: Elements;

function computePageSize(data: Todo[]){
  try {
    const listTop = els.list!.getBoundingClientRect().top;
    const footer = document.querySelector('.app-footer');
    const footerH = footer ? (footer as HTMLElement).getBoundingClientRect().height : 0;
    const available = Math.max(120, window.innerHeight - listTop - footerH - LAYOUT.paginationReserve - LAYOUT.viewportPadding);
    let sampleHeight = cachedSampleHeight || 70;
    if (!cachedSampleHeight && data.length){
      const probe = els.template!.content.firstElementChild!.cloneNode(true) as HTMLElement;
      probe.style.visibility='hidden'; probe.style.position='absolute';
      (probe.querySelector('[data-field="title"]') as HTMLElement).textContent='Sample';
      const desc = probe.querySelector('[data-field="description"]') as HTMLElement | null; if (desc) desc.textContent='Sample';
      els.list!.appendChild(probe); sampleHeight = probe.getBoundingClientRect().height || sampleHeight; els.list!.removeChild(probe); cachedSampleHeight = sampleHeight;
    }
    pageSize = Math.max(1, Math.floor(available / sampleHeight));
  } catch { pageSize = 10; }
}

function getVisibleTodos(): Todo[]{
  const todos = stateManager.todos;
  let arr: Todo[];
  switch (currentFilter){
    case 'active': arr = todos.filter(t=>!t.completed); break;
    case 'completed': arr = todos.filter(t=>t.completed); break;
    default: arr = todos.slice();
  }
  if (groupCompletedLast && currentFilter==='all'){
    const active: Todo[]=[]; const done: Todo[]=[]; for (const t of arr) (t.completed?done:active).push(t); arr = active.concat(done);
  }
  return arr;
}

function updateCount(){
  const active = stateManager.todos.filter(t=>!t.completed).length;
  if (els.count) els.count.textContent = `${active} item${active!==1?'s':''} left`;
}

function updatePagination(meta: { totalPages: number; page: number; pageItemsCount: number; totalItems: number; }){
  if (!els.pagination) return;
  totalPages = meta.totalPages;
  const show = totalPages > 1;
  els.pagination.hidden = !show;
  if (els.pageInfo){
    const startIdx = (meta.page-1)*pageSize + 1;
    const endIdx = startIdx + meta.pageItemsCount - 1;
    els.pageInfo.textContent = `Page ${meta.page}/${meta.totalPages} (${startIdx}-${endIdx} of ${meta.totalItems})`;
  }
  if (els.pagePrev) els.pagePrev.disabled = currentPage<=1;
  if (els.pageNext) els.pageNext.disabled = currentPage>=totalPages;
}

function announce(msg: string){ if(!els.status) return; els.status.textContent = msg; clearTimeout((announce as any)._t); if(msg) (announce as any)._t = setTimeout(()=>{ if(els.status) els.status.textContent=''; }, 4000); }

function rerender(){
  try {
    const visible = getVisibleTodos();
    computePageSize(visible);
  const meta = render({ elements: els, opts: { todos: visible, currentFilter, pageSize, currentPage, groupCompletedLast } });
    updatePagination(meta);
    updateCount();
    syncUndoBtn();
  } catch (err) {
    console.error('Render failed', err);
    announce('Render failed');
  }
}

function syncUndoBtn(){ if (els.undoBtn) els.undoBtn.disabled = stateManager.history.length===0; }

function loadTheme(){
  const t = loadPref(THEME_KEY, null);
  if (t === 'light' || t === 'dark') applyTheme(t,false); else {
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    applyTheme(prefersDark? 'dark':'light', false);
  }
}

function applyTheme(mode: 'light' | 'dark', animate=true){
  const body = document.body;
  body.classList.remove('theme-light','theme-dark','theme-transition');
  if (animate){ requestAnimationFrame(()=>body.classList.add('theme-transition')); setTimeout(()=>body.classList.remove('theme-transition'),400); }
  if (mode==='light') body.classList.add('theme-light'); else if (mode==='dark') body.classList.add('theme-dark');
  savePref(THEME_KEY, mode);
  if (els.themeToggle){
    els.themeToggle.textContent = mode === 'dark' ? '🌞 Light' : '🌚 Dark';
    els.themeToggle.setAttribute('aria-label', `Switch to ${mode==='dark'?'light':'dark'} theme`);
  }
}

function toggleTheme(){
  const current = document.body.classList.contains('theme-dark') ? 'dark' : document.body.classList.contains('theme-light') ? 'light' : null;
  if (!current){ const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches; applyTheme(prefersDark? 'light':'dark'); }
  else applyTheme(current==='dark'? 'light':'dark');
}

function handleAdd(e: Event){
  e.preventDefault();
  const title = els.title!.value.trim();
  if (!title) { els.title!.focus(); return; }
  const desc = els.description!.value.trim();
  const due = els.due!.value || null;
  stateManager.add({ title, description: desc, due });
  currentPage = 1;
  els.form!.reset();
  els.title!.focus();
  rerender();
}

function initEvents(){
  els.form!.addEventListener('submit', handleAdd);
  els.description!.addEventListener('keydown', e => { if ((e as KeyboardEvent).key==='Enter' && !(e as KeyboardEvent).shiftKey){ e.preventDefault(); handleAdd(e); } });
  els.clearCompleted!.addEventListener('click', () => { const c = stateManager.todos.filter(t=>t.completed).length; if(!c){announce('No completed tasks to clear'); return;} if (confirm(`Clear ${c} completed task${c!==1?'s':''}?`)){ stateManager.clearCompleted(); rerender(); announce('Cleared completed tasks'); } });
  els.exportBtn!.addEventListener('click', () => { const blob = new Blob([JSON.stringify(stateManager.todos,null,2)], { type:'application/json' }); const url = URL.createObjectURL(blob); const a=document.createElement('a'); a.href=url; a.download='todos-export.json'; document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url); announce('Exported JSON'); });
  els.importBtn!.addEventListener('click', ()=> els.importFile!.click());
  els.importFile!.addEventListener('change', () => {
    const file = els.importFile!.files![0];
    if(!file) return;
    const reader = new FileReader();
    reader.onload = ev => {
      try {
        const normalized = normalizeImported((ev.target as FileReader).result as string);
        stateManager.replaceAll(normalized, ACTION.IMPORT);
        rerender();
        announce(`Imported ${normalized.length} task${normalized.length!==1?'s':''}`);
      } catch { announce('Import failed'); }
      finally { els.importFile!.value=''; }
    };
    reader.readAsText(file);
  });
  els.sortDue!.addEventListener('click', () => { stateManager.sortDue(); rerender(); announce('Sorted by due date'); });
  els.undoBtn!.addEventListener('click', () => { const r = stateManager.undo(); if (r.changed){ rerender(); announce(r.info || 'Undid'); } });
  document.addEventListener('keydown', e => { if((e.ctrlKey||e.metaKey)&& e.key.toLowerCase()==='z'){ e.preventDefault(); const r=stateManager.undo(); if(r.changed){ rerender(); announce(r.info || 'Undid'); } } });
  els.themeToggle!.addEventListener('click', toggleTheme);
  const groupingBtn = document.getElementById('toggle-grouping'); if (groupingBtn){ function sync(){ groupingBtn!.setAttribute('aria-pressed', groupCompletedLast? 'true':'false'); groupingBtn!.textContent = `Group Done Last: ${groupCompletedLast? 'On':'Off'}`; } sync(); groupingBtn!.addEventListener('click', ()=>{ groupCompletedLast=!groupCompletedLast; saveBooleanPref(GROUP_KEY, groupCompletedLast); sync(); rerender(); announce(groupCompletedLast? 'Completed grouped last':'Grouping off'); }); }
  els.pagePrev!.addEventListener('click', () => { if (currentPage>1){ currentPage--; rerender(); } });
  els.pageNext!.addEventListener('click', () => { if (currentPage < totalPages){ currentPage++; rerender(); } });
  els.title!.addEventListener('input', ()=> { const addBtn = document.getElementById('add-btn') as HTMLButtonElement | null; if(addBtn) addBtn.disabled = !els.title!.value.trim(); });
  els.list!.addEventListener('click', e => {
    const btn = (e.target as HTMLElement).closest('button'); if(!btn) return;
    const li = (e.target as HTMLElement).closest('li.todo-item'); if(!li) return;
    const id = (li as any).dataset.id; const idx = stateManager.todos.findIndex(t=>t.id===id); if(idx===-1) return;
    const todo = stateManager.todos[idx];
    if (btn.classList.contains('delete')) { if(confirm('Delete this task?')) { stateManager.remove(id); rerender(); } }
    else if (btn.classList.contains('edit')) { enterEdit(li as HTMLElement, todo); }
    else if (btn.classList.contains('move-up')) { reorderIfVisible(id, -1); }
    else if (btn.classList.contains('move-down')) { reorderIfVisible(id, 1); }
    else if (btn.classList.contains('save')) { submitEdit(li as HTMLElement, id); }
    else if (btn.classList.contains('cancel')) { exitEdit(li as HTMLElement); announce('Edit cancelled'); }
  });
  els.list!.addEventListener('change', e => { const target = e.target as HTMLElement; if (target.classList.contains('toggle')) { const li = target.closest('li.todo-item'); if(!li) return; const id=(li as any).dataset.id; stateManager.update(id,{ completed: (target as HTMLInputElement).checked }); rerender(); }});
  els.list!.addEventListener('submit', e => { const form = (e.target as HTMLElement).closest('form.edit-form'); if (!form) return; e.preventDefault(); const li = form.closest('li.todo-item'); if (!li) return; submitEdit(li as HTMLElement, (li as any).dataset.id); });
  els.list!.addEventListener('dragstart', e => { if(currentFilter!=='all') return; const li=(e.target as HTMLElement).closest('li.todo-item'); if(!li) return; (e as DragEvent).dataTransfer!.effectAllowed='move'; (e as DragEvent).dataTransfer!.setData('text/plain', (li as any).dataset.id); li.classList.add('dragging'); });
  els.list!.addEventListener('dragend', e => { const li=(e.target as HTMLElement).closest('li.todo-item'); if(li) li.classList.remove('dragging'); els.list!.querySelectorAll('.over').forEach(el=>el.classList.remove('over')); });
  els.list!.addEventListener('dragover', e => { if(currentFilter!=='all') return; const li=(e.target as HTMLElement).closest('li.todo-item'); if(!li) return; e.preventDefault(); if(!li.classList.contains('dragging')) li.classList.add('over'); });
  els.list!.addEventListener('dragleave', e => { const li=(e.target as HTMLElement).closest('li.todo-item'); if(li) li.classList.remove('over'); });
  els.list!.addEventListener('drop', e => { if(currentFilter!=='all') return; e.preventDefault(); const li=(e.target as HTMLElement).closest('li.todo-item'); if(!li) return; li.classList.remove('over'); const fromId = (e as DragEvent).dataTransfer!.getData('text/plain'); if(fromId === (li as any).dataset.id) return; const fromIndex = stateManager.todos.findIndex(t=>t.id===fromId); const toIndex = stateManager.todos.findIndex(t=>t.id===(li as any).dataset.id); stateManager.reorder(fromIndex,toIndex); rerender(); announce('Item moved'); });
  els.filterRadios.forEach(r => r.addEventListener('change', ()=>{ currentFilter = r.value as any; currentPage=1; rerender(); }));
  window.addEventListener('resize', () => { if(window.innerHeight!== lastViewportH){ lastViewportH = window.innerHeight; cachedSampleHeight=null; currentPage=1; rerender(); } });
}

function reorderIfVisible(id: string, delta: number){
  if(currentFilter!=='all') return;
  const idx = stateManager.todos.findIndex(t=>t.id===id);
  if(idx===-1) return;
  stateManager.reorder(idx, idx+delta);
  rerender();
}

function enterEdit(li: HTMLElement, todo: Todo){
  const form = li.querySelector('.edit-form') as HTMLElement;
  const view = li.querySelector('.view-mode') as HTMLElement;
  const titleInput = li.querySelector('.edit-title') as HTMLInputElement;
  const descInput = li.querySelector('.edit-description') as HTMLTextAreaElement;
  const dueInput = li.querySelector('.edit-due') as HTMLInputElement | null;
  titleInput.value = todo.title;
  descInput.value= todo.description;
  if(dueInput) dueInput.value = todo.due||'';
  form.hidden=false; view.hidden=true; titleInput.focus();
}
function exitEdit(li: HTMLElement){
  const form = li.querySelector('.edit-form') as HTMLElement;
  const view = li.querySelector('.view-mode') as HTMLElement;
  form.hidden=true; view.hidden=false;
  const btn = li.querySelector('button.edit') as HTMLButtonElement | null; if(btn) btn.focus();
}
function submitEdit(li: HTMLElement, id: string){
  const title = (li.querySelector('.edit-title') as HTMLInputElement).value.trim();
  if(!title){ (li.querySelector('.edit-title') as HTMLInputElement).focus(); return; }
  const desc = (li.querySelector('.edit-description') as HTMLTextAreaElement).value.trim();
  const dueInput = li.querySelector('.edit-due') as HTMLInputElement | null;
  const due = dueInput && dueInput.value ? dueInput.value : null;
  stateManager.update(id,{ title, description: desc, due });
  rerender();
  const target = [...els.list!.children].find(c=>(c as any).dataset.id===id) as HTMLElement | undefined; if(target){ const btn=target.querySelector('button.edit') as HTMLButtonElement | null; if(btn) btn.focus(); }
}

async function init(){
  els = collectElements();
  const todos = await loadTodos();
  stateManager = new State(todos);
  groupCompletedLast = loadBooleanPref(GROUP_KEY, true);
  if (stateManager.todos.length>1){
    const prevOrder = stateManager.todos.map(t=>t.id).join('|');
    const sorted = stateManager.todos.slice().sort((a,b)=> b.createdAt - a.createdAt);
    if (sorted.map(t=>t.id).join('|')!==prevOrder){
  stateManager.replaceAll(sorted, ACTION.INITIAL_REORDER as any);
    }
  }
  loadTheme();
  initEvents();
  rerender();
  const addBtn = document.getElementById('add-btn') as HTMLButtonElement | null; if(addBtn) addBtn.disabled = !els.title!.value.trim();
  document.body.dataset.todoBoot = 'module';
}

document.addEventListener('DOMContentLoaded', () => { void init(); });