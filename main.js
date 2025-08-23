import { THEME_KEY, GROUP_KEY, ACTION, LAYOUT } from './constants.js';
console.log('[BeastTODO] main.js module loaded');
import { loadTodos } from './storage.js';
import { loadBooleanPref, saveBooleanPref, loadPref, savePref } from './prefs.js';
import { State } from './state.js';
import { isValidDateString } from './util.js';
import { render } from './view.js';

/** @type {State} */
let stateManager;
let currentFilter = 'all';
let groupCompletedLast = true;
let currentPage = 1;
let pageSize = 10;
let lastViewportH = window.innerHeight;
let cachedSampleHeight = null;
let totalPages = 1;

const els = {};

function q(id){ return document.getElementById(id); }

function announce(msg){
  if (!els.status) return;
  els.status.textContent = msg;
  clearTimeout(announce._t);
  if (msg) announce._t = setTimeout(()=>{ els.status.textContent=''; }, 4000);
}

/**
 * Compute adaptive page size based on available vertical space and a sampled item height.
 */
function computePageSize(data){
  try {
    const listTop = els.list.getBoundingClientRect().top;
    const footer = document.querySelector('.app-footer');
    const footerH = footer ? footer.getBoundingClientRect().height : 0;
    const available = Math.max(120, window.innerHeight - listTop - footerH - LAYOUT.paginationReserve - LAYOUT.viewportPadding);
    let sampleHeight = cachedSampleHeight || 70;
    if (!cachedSampleHeight && data.length){
      const probe = els.template.content.firstElementChild.cloneNode(true);
      probe.style.visibility='hidden'; probe.style.position='absolute';
      probe.querySelector('[data-field="title"]').textContent='Sample';
      const desc = probe.querySelector('[data-field="description"]'); if (desc) desc.textContent='Sample';
      els.list.appendChild(probe); sampleHeight = probe.getBoundingClientRect().height || sampleHeight; els.list.removeChild(probe); cachedSampleHeight = sampleHeight;
    }
    pageSize = Math.max(1, Math.floor(available / sampleHeight));
  } catch { pageSize = 10; }
}

/** Derive filtered + optionally grouped todo array */
function getVisibleTodos(){
  let arr;
  const todos = stateManager.todos;
  switch (currentFilter){
    case 'active': arr = todos.filter(t=>!t.completed); break;
    case 'completed': arr = todos.filter(t=>t.completed); break;
    default: arr = todos.slice();
  }
  if (groupCompletedLast && currentFilter==='all'){
    const active=[]; const done=[]; for (const t of arr) (t.completed?done:active).push(t); arr = active.concat(done);
  }
  return arr;
}

function updateCount(){
  const active = stateManager.todos.filter(t=>!t.completed).length;
  if (els.count) els.count.textContent = `${active} item${active!==1?'s':''} left`;
}

function updatePagination(meta){
  if (!els.pagination) return;
  totalPages = meta.totalPages;
  const show = totalPages > 1;
  els.pagination.hidden = !show;
  if (els.pageInfo){
    const startIdx = (meta.page-1)*pageSize + 1;
    const endIdx = startIdx + meta.pageItemsCount - 1;
    els.pageInfo.textContent = `Page ${meta.page}/${meta.totalPages} (${startIdx}-${endIdx} of ${meta.totalItems})`;
  }
  els.pagePrev.disabled = currentPage<=1;
  els.pageNext.disabled = currentPage>=totalPages;
}

/** Central render pipeline: compute page size, render, then update UI affordances */
function rerender(){
  try {
    const visible = getVisibleTodos();
    computePageSize(visible);
    const meta = render({ state: stateManager, elements: els, opts: { todos: visible, currentFilter, pageSize, currentPage, groupCompletedLast } });
    updatePagination(meta);
    updateCount();
    syncUndoBtn();
    if (stateManager.todos.length && !meta.totalItems) {
      console.warn('Diagnostic: todos loaded but meta.totalItems=0', stateManager.todos);
    }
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

function applyTheme(mode, animate=true){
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

function handleAdd(e){
  e.preventDefault();
  const title = els.title.value.trim();
  if (!title) { els.title.focus(); return; }
  const desc = els.description.value.trim();
  const due = els.due.value || null;
  stateManager.add({ title, description: desc, due });
  currentPage = 1;
  els.form.reset();
  els.title.focus();
  rerender();
}

/** Wire all DOM event handlers (delegated where practical) */
function initEvents(){
  els.form.addEventListener('submit', handleAdd);
  els.description.addEventListener('keydown', e => { if (e.key==='Enter' && !e.shiftKey){ e.preventDefault(); handleAdd(e); } });
  els.clearCompleted.addEventListener('click', () => { const c = stateManager.todos.filter(t=>t.completed).length; if(!c){announce('No completed tasks to clear'); return;} if (confirm(`Clear ${c} completed task${c!==1?'s':''}?`)){ stateManager.clearCompleted(); rerender(); announce('Cleared completed tasks'); } });
  els.exportBtn.addEventListener('click', () => { const blob = new Blob([JSON.stringify(stateManager.todos,null,2)], { type:'application/json' }); const url = URL.createObjectURL(blob); const a=document.createElement('a'); a.href=url; a.download='todos-export.json'; document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url); announce('Exported JSON'); });
  els.importBtn.addEventListener('click', ()=> els.importFile.click());
  els.importFile.addEventListener('change', () => {
    const file = els.importFile.files[0];
    if(!file) return;
    const reader = new FileReader();
    reader.onload = ev => {
      try {
        const normalized = normalizeImported(ev.target.result);
        stateManager.replaceAll(normalized, ACTION.IMPORT);
        rerender();
        announce(`Imported ${normalized.length} task${normalized.length!==1?'s':''}`);
      } catch { announce('Import failed'); }
      finally { els.importFile.value=''; }
    };
    reader.readAsText(file);
  });
  els.sortDue.addEventListener('click', () => { stateManager.sortDue(); rerender(); announce('Sorted by due date'); });
  els.undoBtn.addEventListener('click', () => { const r = stateManager.undo(); if (r.changed){ rerender(); announce(r.info); } });
  document.addEventListener('keydown', e => { if((e.ctrlKey||e.metaKey)&& e.key.toLowerCase()==='z'){ e.preventDefault(); const r=stateManager.undo(); if(r.changed){ rerender(); announce(r.info); } } });
  els.themeToggle.addEventListener('click', toggleTheme);
  const groupingBtn = document.getElementById('toggle-grouping'); if (groupingBtn){ function sync(){ groupingBtn.setAttribute('aria-pressed', groupCompletedLast? 'true':'false'); groupingBtn.textContent = `Group Done Last: ${groupCompletedLast? 'On':'Off'}`; } sync(); groupingBtn.addEventListener('click', ()=>{ groupCompletedLast=!groupCompletedLast; saveBooleanPref(GROUP_KEY, groupCompletedLast); sync(); rerender(); announce(groupCompletedLast? 'Completed grouped last':'Grouping off'); }); }
  els.pagePrev.addEventListener('click', () => { if (currentPage>1){ currentPage--; rerender(); } });
  els.pageNext.addEventListener('click', () => { if (currentPage < totalPages){ currentPage++; rerender(); } });
  els.title.addEventListener('input', ()=> { const addBtn = document.getElementById('add-btn'); if(addBtn) addBtn.disabled = !els.title.value.trim(); });
  // Delegated list events
  els.list.addEventListener('click', e => {
    const btn = e.target.closest('button'); if(!btn) return;
    const li = e.target.closest('li.todo-item'); if(!li) return;
    const id = li.dataset.id; const idx = stateManager.todos.findIndex(t=>t.id===id); if(idx===-1) return;
    const todo = stateManager.todos[idx];
    if (btn.classList.contains('delete')) { if(confirm('Delete this task?')) { stateManager.remove(id); rerender(); } }
    else if (btn.classList.contains('edit')) { enterEdit(li, todo); }
    else if (btn.classList.contains('move-up')) { reorderIfVisible(id, -1); }
    else if (btn.classList.contains('move-down')) { reorderIfVisible(id, 1); }
    else if (btn.classList.contains('save')) { submitEdit(li, id); }
    else if (btn.classList.contains('cancel')) { exitEdit(li); announce('Edit cancelled'); }
  });
  els.list.addEventListener('change', e => { if (e.target.classList.contains('toggle')) { const li = e.target.closest('li.todo-item'); const id=li.dataset.id; stateManager.update(id,{ completed: e.target.checked }); rerender(); }});
  els.list.addEventListener('submit', e => { const form = e.target.closest('form.edit-form'); if (!form) return; e.preventDefault(); const li = form.closest('li.todo-item'); if (!li) return; submitEdit(li, li.dataset.id); });
  // Drag & drop only when all filter
  els.list.addEventListener('dragstart', e => { if(currentFilter!=='all') return; const li=e.target.closest('li.todo-item'); if(!li) return; e.dataTransfer.effectAllowed='move'; e.dataTransfer.setData('text/plain', li.dataset.id); li.classList.add('dragging'); });
  els.list.addEventListener('dragend', e => { const li=e.target.closest('li.todo-item'); if(li) li.classList.remove('dragging'); els.list.querySelectorAll('.over').forEach(el=>el.classList.remove('over')); });
  els.list.addEventListener('dragover', e => { if(currentFilter!=='all') return; const li=e.target.closest('li.todo-item'); if(!li) return; e.preventDefault(); if(!li.classList.contains('dragging')) li.classList.add('over'); });
  els.list.addEventListener('dragleave', e => { const li=e.target.closest('li.todo-item'); if(li) li.classList.remove('over'); });
  els.list.addEventListener('drop', e => { if(currentFilter!=='all') return; e.preventDefault(); const li=e.target.closest('li.todo-item'); if(!li) return; li.classList.remove('over'); const fromId = e.dataTransfer.getData('text/plain'); if(fromId === li.dataset.id) return; const fromIndex = stateManager.todos.findIndex(t=>t.id===fromId); const toIndex = stateManager.todos.findIndex(t=>t.id===li.dataset.id); stateManager.reorder(fromIndex,toIndex); rerender(); announce('Item moved'); });
  els.filterRadios.forEach(r => r.addEventListener('change', ()=>{ currentFilter = r.value; currentPage=1; rerender(); }));
  window.addEventListener('resize', () => { if(window.innerHeight!== lastViewportH){ lastViewportH = window.innerHeight; cachedSampleHeight=null; currentPage=1; rerender(); } });
}

function reorderIfVisible(id, delta){
  if(currentFilter!=='all') return;
  const idx = stateManager.todos.findIndex(t=>t.id===id);
  if(idx===-1) return;
  stateManager.reorder(idx, idx+delta);
  rerender();
}

function enterEdit(li, todo){
  const form = li.querySelector('.edit-form');
  const view = li.querySelector('.view-mode');
  const titleInput = li.querySelector('.edit-title');
  const descInput = li.querySelector('.edit-description');
  const dueInput = li.querySelector('.edit-due');
  titleInput.value = todo.title;
  descInput.value= todo.description;
  if(dueInput) dueInput.value = todo.due||'';
  form.hidden=false; view.hidden=true; titleInput.focus();
}
function exitEdit(li){
  const form = li.querySelector('.edit-form');
  const view = li.querySelector('.view-mode');
  form.hidden=true; view.hidden=false;
  const btn = li.querySelector('button.edit'); if(btn) btn.focus();
}
function submitEdit(li, id){
  const title = li.querySelector('.edit-title').value.trim();
  if(!title){ li.querySelector('.edit-title').focus(); return; }
  const desc = li.querySelector('.edit-description').value.trim();
  const dueInput = li.querySelector('.edit-due');
  const due = dueInput && dueInput.value ? dueInput.value : null;
  stateManager.update(id,{ title, description: desc, due });
  rerender();
  const target = [...els.list.children].find(c=>c.dataset.id===id); if(target){ const btn=target.querySelector('button.edit'); if(btn) btn.focus(); }
}

function init(){
  console.log('[BeastTODO] init start');
  // Collect elements
  els.form = q('todo-form'); els.title=q('title'); els.description=q('description'); els.due=q('due'); els.list=q('todo-list'); els.empty=q('empty-message'); els.count=q('count'); els.template=q('todo-item-template'); els.clearCompleted=q('clear-completed'); els.exportBtn=q('export-json'); els.importBtn=q('import-json'); els.importFile=q('import-file'); els.status=q('status'); els.undoBtn=q('undo-btn'); els.themeToggle=q('theme-toggle'); els.sortDue=q('sort-due'); els.pagination=q('pagination'); els.pagePrev=q('page-prev'); els.pageNext=q('page-next'); els.pageInfo=q('page-info'); els.filterRadios=document.querySelectorAll('input[name="filter"]');
  // Load
  const initial = loadTodos();
  stateManager = new State(initial);
  groupCompletedLast = loadBooleanPref(GROUP_KEY, true);
  // Newest-first initial reorder
  if (stateManager.todos.length>1){ const prevOrder = stateManager.todos.map(t=>t.id).join('|'); const sorted = stateManager.todos.slice().sort((a,b)=> b.createdAt - a.createdAt); if (sorted.map(t=>t.id).join('|')!==prevOrder){ stateManager.replaceAll(sorted, ACTION.INITIAL_REORDER); }}
  loadTheme();
  initEvents();
  rerender();
  // Enable add button logic
  const addBtn = document.getElementById('add-btn'); if(addBtn) addBtn.disabled = !els.title.value.trim();
  document.body.dataset.todoBoot = 'module';
  console.log('[BeastTODO] init complete, todos:', stateManager.todos.length);
}

document.addEventListener('DOMContentLoaded', init);

// ---------- Import normalization ----------
function normalizeImported(raw){
  const data = JSON.parse(raw);
  if(!Array.isArray(data)) throw new Error('Invalid');
  const MAX=5000;
  const seen=new Set();
  const valid=[];
  for(const item of data){
    if(!item || typeof item.title!=='string') continue;
    let id = (item.id && typeof item.id==='string')? item.id : null;
    if(!id || seen.has(id)) id = (crypto.randomUUID?crypto.randomUUID():Math.random().toString(36).slice(2));
    seen.add(id);
    valid.push({ ...item, id });
    if(valid.length>=MAX) break;
  }
  const now=Date.now();
  return valid.map(v=>({
    id: v.id,
    title: String(v.title).trim().slice(0,200)||'Untitled',
    description: v.description? String(v.description).slice(0,500):'',
    completed: !!v.completed,
    createdAt: typeof v.createdAt==='number'? v.createdAt: now,
    updatedAt: typeof v.updatedAt==='number'? v.updatedAt: now,
    due: isValidDateString(v.due)? v.due: null
  }));
}
