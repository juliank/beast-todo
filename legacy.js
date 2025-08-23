/* Beast TODO legacy bundle (fallback for file:// or non-module environments) */
/* eslint-disable no-empty */
(function(){
  'use strict';
  // ===== Constants =====
  const STORAGE_KEY = 'beast_todos_v1';
  const THEME_KEY = 'beast_todos_theme';
  const GROUP_KEY = 'beast_todos_group_completed_last';
  const HISTORY_LIMIT = 200;
  const LAYOUT = { paginationReserve: 40, viewportPadding: 24, widthRecalcDelta: 80 };
  const ACTION = { ADD:'add', UPDATE:'update', DELETE:'delete', REORDER:'reorder', CLEAR_COMPLETED:'clearCompleted', IMPORT:'import', SORT_DUE:'sortDue', INITIAL_REORDER:'initialReorder' };

  // ===== Utilities =====
  function uuidv4(){ if (window.crypto && crypto.randomUUID) return crypto.randomUUID(); return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g,c=>{ const r=Math.random()*16|0; const v=c==='x'?r:(r&0x3|0x8); return v.toString(16); }); }
  function isValidDateString(d){ return typeof d==='string' && /^\d{4}-\d{2}-\d{2}$/.test(d) && !isNaN(new Date(d+'T00:00:00Z').getTime()); }
  function isOverdue(todo){ if(!todo.due || todo.completed) return false; const due=new Date(todo.due+'T00:00:00Z'); const today=new Date(); const tu=Date.UTC(today.getUTCFullYear(),today.getUTCMonth(),today.getUTCDate()); const du=Date.UTC(due.getUTCFullYear(),due.getUTCMonth(),due.getUTCDate()); return du < tu; }

  // ===== Prefs / Storage =====
  function loadPref(key, fallback){ try { const v=localStorage.getItem(key); return v===null?fallback:v; } catch { return fallback; } }
  function savePref(key,val){ try { localStorage.setItem(key,val); } catch {} }
  function loadBooleanPref(key, fallback=true){ const v=loadPref(key, fallback?'on':'off'); return v==='on'; }
  function saveBooleanPref(key,val){ savePref(key,val?'on':'off'); }
  function loadTodos(){ try { const raw=localStorage.getItem(STORAGE_KEY); if(!raw) return []; const p=JSON.parse(raw); return Array.isArray(p)?p:[]; } catch { return []; } }
  function saveTodos(t){ try { localStorage.setItem(STORAGE_KEY, JSON.stringify(t)); } catch {} }

  // ===== State Manager =====
  class State { constructor(initial=[]) { this.todos=initial; this.history=[]; } pushHistory(e){ this.history.push(e); if(this.history.length>HISTORY_LIMIT) this.history.shift(); }
    add({title,description='',due=null}){ const now=Date.now(); const todo={ id:uuidv4(), title, description, completed:false, createdAt:now, updatedAt: now, due }; this.todos.unshift(todo); this.pushHistory({ type:ACTION.ADD, id:todo.id }); saveTodos(this.todos); return todo; }
    update(id, patch){ const idx=this.todos.findIndex(t=>t.id===id); if(idx===-1) return; const prev={...this.todos[idx]}; const next={...prev,...patch}; const changed=Object.keys(patch).some(k=>next[k]!==prev[k]); if(!changed) return; this.todos[idx]={ ...next, updatedAt: Date.now() }; this.pushHistory({ type:ACTION.UPDATE, before:prev, after:{...this.todos[idx]} }); saveTodos(this.todos); }
    remove(id){ const idx=this.todos.findIndex(t=>t.id===id); if(idx===-1) return; const [removed]=this.todos.splice(idx,1); this.pushHistory({ type:ACTION.DELETE, todo:removed, index:idx }); saveTodos(this.todos); }
    reorder(from,to){ if(to<0||to>=this.todos.length||from===to) return; const prevOrder=this.todos.map(t=>t.id); const [item]=this.todos.splice(from,1); this.todos.splice(to,0,item); this.pushHistory({ type:ACTION.REORDER, prevOrder, nextOrder:this.todos.map(t=>t.id) }); saveTodos(this.todos); }
    clearCompleted(){ const prev=this.todos.slice(); this.todos=this.todos.filter(t=>!t.completed); this.pushHistory({ type:ACTION.CLEAR_COMPLETED, prev }); saveTodos(this.todos); }
    replaceAll(newTodos, type=ACTION.IMPORT){ const prev=this.todos.slice(); this.todos=newTodos; this.pushHistory({ type, prev }); saveTodos(this.todos); }
    sortDue(){ const prev=this.todos.slice(); this.todos.sort((a,b)=>{ if(!a.due && !b.due) return a.createdAt - b.createdAt; if(!a.due) return 1; if(!b.due) return -1; if(a.due===b.due) return a.createdAt - b.createdAt; return a.due.localeCompare(b.due); }); this.pushHistory({ type:ACTION.SORT_DUE, prev }); saveTodos(this.todos); }
    undo(){ const action=this.history.pop(); if(!action) return { changed:false }; switch(action.type){ case ACTION.ADD:{ const idx=this.todos.findIndex(t=>t.id===action.id); if(idx!==-1) this.todos.splice(idx,1); saveTodos(this.todos); return { changed:true, info:'Undid add' }; } case ACTION.DELETE:{ this.todos.splice(action.index,0,action.todo); saveTodos(this.todos); return { changed:true, info:'Undid delete' }; } case ACTION.UPDATE:{ const idx=this.todos.findIndex(t=>t.id===action.after.id); if(idx!==-1) this.todos[idx]=action.before; saveTodos(this.todos); return { changed:true, info:'Undid edit' }; } case ACTION.REORDER:{ if(Array.isArray(action.prevOrder)){ const map=new Map(this.todos.map(t=>[t.id,t])); const restored=[]; for(const id of action.prevOrder){ if(map.has(id)){ restored.push(map.get(id)); map.delete(id);} } for(const rem of map.values()) restored.push(rem); this.todos=restored; saveTodos(this.todos); return { changed:true, info:'Undid reorder' }; } break; } case ACTION.CLEAR_COMPLETED: case ACTION.IMPORT: case ACTION.SORT_DUE: case ACTION.INITIAL_REORDER:{ this.todos=action.prev; saveTodos(this.todos); return { changed:true, info:'Undid list change' }; } } return { changed:false }; }
  }

  // ===== DOM / Rendering =====
  const els={}; let stateManager; let currentFilter='all'; let groupCompletedLast=true; let currentPage=1; let pageSize=10; let totalPages=1; let lastViewportH=window.innerHeight; let cachedSampleHeight=null;
  function q(id){ return document.getElementById(id); }
  function announce(msg){ if(!els.status) return; els.status.textContent=msg; clearTimeout(announce._t); if(msg) announce._t=setTimeout(()=>{ els.status.textContent=''; },4000); }
  function computePageSize(data){ try { const listTop=els.list.getBoundingClientRect().top; const footer=document.querySelector('.app-footer'); const footerH=footer? footer.getBoundingClientRect().height:0; const available=Math.max(120, window.innerHeight - listTop - footerH - LAYOUT.paginationReserve - LAYOUT.viewportPadding); let sampleHeight=cachedSampleHeight||70; if(!cachedSampleHeight && data.length){ const probe=els.template.content.firstElementChild.cloneNode(true); probe.style.visibility='hidden'; probe.style.position='absolute'; probe.querySelector('[data-field="title"]').textContent='Sample'; const desc=probe.querySelector('[data-field="description"]'); if(desc) desc.textContent='Sample'; els.list.appendChild(probe); sampleHeight=probe.getBoundingClientRect().height||sampleHeight; els.list.removeChild(probe); cachedSampleHeight=sampleHeight; } pageSize=Math.max(1, Math.floor(available/sampleHeight)); } catch { pageSize=10; } }
  function getVisibleTodos(){ let arr; const todos=stateManager.todos; switch(currentFilter){ case 'active': arr=todos.filter(t=>!t.completed); break; case 'completed': arr=todos.filter(t=>t.completed); break; default: arr=todos.slice(); } if(groupCompletedLast && currentFilter==='all'){ const active=[]; const done=[]; for(const t of arr)(t.completed?done:active).push(t); arr=active.concat(done);} return arr; }
  function updateCount(){ const active=stateManager.todos.filter(t=>!t.completed).length; if(els.count) els.count.textContent=`${active} item${active!==1?'s':''} left`; }
  function updatePagination(meta){ if(!els.pagination) return; totalPages=meta.totalPages; els.pagination.hidden = totalPages<=1; if(els.pageInfo){ const startIdx=(meta.page-1)*pageSize + 1; const endIdx=startIdx + meta.pageItemsCount - 1; els.pageInfo.textContent=`Page ${meta.page}/${meta.totalPages} (${startIdx}-${endIdx} of ${meta.totalItems})`; } els.pagePrev.disabled=currentPage<=1; els.pageNext.disabled=currentPage>=totalPages; }
  function syncUndoBtn(){ if(els.undoBtn) els.undoBtn.disabled = stateManager.history.length===0; }
  function renderList(visible){ els.list.innerHTML=''; const totalItems=visible.length; const totalPagesLocal=Math.max(1, Math.ceil(totalItems / pageSize)); if(currentPage>totalPagesLocal) currentPage=totalPagesLocal; const start=(currentPage-1)*pageSize; const pageItems=visible.slice(start, start+pageSize); els.empty.hidden = totalItems !== 0; for(const todo of pageItems){ const li=els.template.content.firstElementChild.cloneNode(true); li.dataset.id=todo.id; if(todo.completed) li.classList.add('completed'); li.querySelector('.toggle').checked=!!todo.completed; li.querySelector('[data-field="title"]').textContent=todo.title; const descEl=li.querySelector('[data-field="description"]'); descEl.textContent=todo.description; descEl.hidden=!todo.description; const createdEl=li.querySelector('[data-field="created"]'); if(createdEl) createdEl.textContent=new Date(todo.createdAt).toLocaleString([],{dateStyle:'short', timeStyle:'short'}); const dueEl=li.querySelector('[data-field="due"]'); if(dueEl){ if(todo.due){ dueEl.textContent='Due '+ new Date(todo.due+'T00:00:00').toLocaleDateString(); dueEl.classList.toggle('overdue', isOverdue(todo)); } else dueEl.textContent=''; } els.list.appendChild(li); }
    return { totalItems, totalPages: totalPagesLocal, pageItemsCount: pageItems.length, page: currentPage };
  }
  function rerender(){ try { const visible=getVisibleTodos(); computePageSize(visible); const meta=renderList(visible); updatePagination(meta); updateCount(); syncUndoBtn(); } catch(err){ console.error('Legacy render failed', err); announce('Render failed'); } }

  // ===== Theme =====
  function applyTheme(mode, animate=true){ const body=document.body; body.classList.remove('theme-light','theme-dark','theme-transition'); if(animate){ requestAnimationFrame(()=>body.classList.add('theme-transition')); setTimeout(()=>body.classList.remove('theme-transition'),400);} if(mode==='light') body.classList.add('theme-light'); else if(mode==='dark') body.classList.add('theme-dark'); savePref(THEME_KEY, mode); if(els.themeToggle){ els.themeToggle.textContent = mode==='dark'? '🌞 Light':'🌚 Dark'; els.themeToggle.setAttribute('aria-label', `Switch to ${mode==='dark'?'light':'dark'} theme`); } }
  function loadTheme(){ const t=loadPref(THEME_KEY,null); if(t==='light'||t==='dark') applyTheme(t,false); else { const prefersDark=window.matchMedia('(prefers-color-scheme: dark)').matches; applyTheme(prefersDark?'dark':'light', false); } }
  function toggleTheme(){ const current=document.body.classList.contains('theme-dark')?'dark': document.body.classList.contains('theme-light')?'light':null; if(!current){ const prefersDark=window.matchMedia('(prefers-color-scheme: dark)').matches; applyTheme(prefersDark?'light':'dark'); } else applyTheme(current==='dark'?'light':'dark'); }

  // ===== Interaction Helpers =====
  function reorderIfVisible(id, delta){ if(currentFilter!=='all') return; const idx=stateManager.todos.findIndex(t=>t.id===id); if(idx===-1) return; stateManager.reorder(idx, idx+delta); rerender(); }
  function enterEdit(li,todo){ const form=li.querySelector('.edit-form'); const view=li.querySelector('.view-mode'); const title=li.querySelector('.edit-title'); const desc=li.querySelector('.edit-description'); const due=li.querySelector('.edit-due'); title.value=todo.title; desc.value=todo.description; if(due) due.value=todo.due||''; form.hidden=false; view.hidden=true; title.focus(); }
  function exitEdit(li){ const form=li.querySelector('.edit-form'); const view=li.querySelector('.view-mode'); form.hidden=true; view.hidden=false; const btn=li.querySelector('button.edit'); if(btn) btn.focus(); }
  function submitEdit(li,id){ const title=li.querySelector('.edit-title').value.trim(); if(!title){ li.querySelector('.edit-title').focus(); return; } const desc=li.querySelector('.edit-description').value.trim(); const dueInput=li.querySelector('.edit-due'); const due = dueInput && dueInput.value ? dueInput.value : null; stateManager.update(id,{ title, description:desc, due }); rerender(); const target=[...els.list.children].find(c=>c.dataset.id===id); if(target){ const btn=target.querySelector('button.edit'); if(btn) btn.focus(); } }

  function initEvents(){
    els.form.addEventListener('submit', handleAdd);
    els.description.addEventListener('keydown', e=>{ if(e.key==='Enter' && !e.shiftKey){ e.preventDefault(); handleAdd(e); } });
    els.clearCompleted.addEventListener('click', ()=>{ const c=stateManager.todos.filter(t=>t.completed).length; if(!c){ announce('No completed tasks to clear'); return; } if(confirm(`Clear ${c} completed task${c!==1?'s':''}?`)){ stateManager.clearCompleted(); rerender(); announce('Cleared completed tasks'); } });
    els.exportBtn.addEventListener('click', ()=>{ const blob=new Blob([JSON.stringify(stateManager.todos,null,2)],{type:'application/json'}); const url=URL.createObjectURL(blob); const a=document.createElement('a'); a.href=url; a.download='todos-export.json'; document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url); announce('Exported JSON'); });
    els.importBtn.addEventListener('click', ()=> els.importFile.click());
    els.importFile.addEventListener('change', ()=>{ const file=els.importFile.files[0]; if(!file) return; const reader=new FileReader(); reader.onload=e=>{ try { const data=JSON.parse(e.target.result); if(!Array.isArray(data)) throw new Error(); const MAX=5000; const seen=new Set(); const valid=[]; for(const item of data){ if(!item|| typeof item.title!=='string') continue; let id=(item.id && typeof item.id==='string')? item.id:null; if(!id || seen.has(id)) id=uuidv4(); seen.add(id); valid.push({...item,id}); if(valid.length>=MAX) break; } const now=Date.now(); const normalized=valid.map(v=>({ id:v.id, title:String(v.title).trim().slice(0,200)||'Untitled', description:v.description?String(v.description).slice(0,500):'', completed:!!v.completed, createdAt: typeof v.createdAt==='number'? v.createdAt: now, updatedAt: typeof v.updatedAt==='number'? v.updatedAt: now, due: isValidDateString(v.due)? v.due: null })); stateManager.replaceAll(normalized, ACTION.IMPORT); rerender(); announce(`Imported ${normalized.length} task${normalized.length!==1?'s':''}`); } catch { announce('Import failed'); } finally { els.importFile.value=''; } }; reader.readAsText(file); });
    els.sortDue.addEventListener('click', ()=>{ stateManager.sortDue(); rerender(); announce('Sorted by due date'); });
    els.undoBtn.addEventListener('click', ()=>{ const r=stateManager.undo(); if(r.changed){ rerender(); announce(r.info); } });
    document.addEventListener('keydown', e=>{ if((e.ctrlKey||e.metaKey) && e.key.toLowerCase()==='z'){ e.preventDefault(); const r=stateManager.undo(); if(r.changed){ rerender(); announce(r.info); } } });
    els.themeToggle.addEventListener('click', toggleTheme);
    const groupingBtn=document.getElementById('toggle-grouping'); if(groupingBtn){ function sync(){ groupingBtn.setAttribute('aria-pressed', groupCompletedLast?'true':'false'); groupingBtn.textContent=`Group Done Last: ${groupCompletedLast?'On':'Off'}`; } sync(); groupingBtn.addEventListener('click', ()=>{ groupCompletedLast=!groupCompletedLast; saveBooleanPref(GROUP_KEY, groupCompletedLast); sync(); rerender(); announce(groupCompletedLast?'Completed grouped last':'Grouping off'); }); }
    els.pagePrev.addEventListener('click', ()=>{ if(currentPage>1){ currentPage--; rerender(); } });
    els.pageNext.addEventListener('click', ()=>{ if(currentPage<totalPages){ currentPage++; rerender(); } });
    els.title.addEventListener('input', ()=>{ const addBtn=document.getElementById('add-btn'); if(addBtn) addBtn.disabled=!els.title.value.trim(); });
    // Delegated list events
    els.list.addEventListener('click', e=>{ const btn=e.target.closest('button'); if(!btn) return; const li=e.target.closest('li.todo-item'); if(!li) return; const id=li.dataset.id; const idx=stateManager.todos.findIndex(t=>t.id===id); if(idx===-1) return; const todo=stateManager.todos[idx]; if(btn.classList.contains('delete')){ if(confirm('Delete this task?')){ stateManager.remove(id); rerender(); } } else if(btn.classList.contains('edit')){ enterEdit(li,todo); } else if(btn.classList.contains('move-up')){ reorderIfVisible(id,-1); } else if(btn.classList.contains('move-down')){ reorderIfVisible(id,1); } else if(btn.classList.contains('save')){ submitEdit(li,id); } else if(btn.classList.contains('cancel')){ exitEdit(li); announce('Edit cancelled'); } });
    els.list.addEventListener('change', e=>{ if(e.target.classList.contains('toggle')){ const li=e.target.closest('li.todo-item'); if(!li) return; stateManager.update(li.dataset.id,{ completed:e.target.checked }); rerender(); } });
    els.list.addEventListener('submit', e=>{ const form=e.target.closest('form.edit-form'); if(!form) return; e.preventDefault(); const li=form.closest('li.todo-item'); if(li) submitEdit(li, li.dataset.id); });
    // Drag & drop (all view only)
    els.list.addEventListener('dragstart', e=>{ if(currentFilter!=='all') return; const li=e.target.closest('li.todo-item'); if(!li) return; e.dataTransfer.effectAllowed='move'; e.dataTransfer.setData('text/plain', li.dataset.id); li.classList.add('dragging'); });
    els.list.addEventListener('dragend', e=>{ const li=e.target.closest('li.todo-item'); if(li) li.classList.remove('dragging'); els.list.querySelectorAll('.over').forEach(el=>el.classList.remove('over')); });
    els.list.addEventListener('dragover', e=>{ if(currentFilter!=='all') return; const li=e.target.closest('li.todo-item'); if(!li) return; e.preventDefault(); if(!li.classList.contains('dragging')) li.classList.add('over'); });
    els.list.addEventListener('dragleave', e=>{ const li=e.target.closest('li.todo-item'); if(li) li.classList.remove('over'); });
    els.list.addEventListener('drop', e=>{ if(currentFilter!=='all') return; e.preventDefault(); const li=e.target.closest('li.todo-item'); if(!li) return; li.classList.remove('over'); const fromId=e.dataTransfer.getData('text/plain'); if(fromId===li.dataset.id) return; const fromIdx=stateManager.todos.findIndex(t=>t.id===fromId); const toIdx=stateManager.todos.findIndex(t=>t.id===li.dataset.id); stateManager.reorder(fromIdx,toIdx); rerender(); announce('Item moved'); });
    els.filterRadios.forEach(r=> r.addEventListener('change',()=>{ currentFilter=r.value; currentPage=1; rerender(); }));
    window.addEventListener('resize', ()=>{ if(window.innerHeight!==lastViewportH){ lastViewportH=window.innerHeight; cachedSampleHeight=null; currentPage=1; rerender(); } });
  }

  function handleAdd(e){ e.preventDefault(); const title=els.title.value.trim(); if(!title){ els.title.focus(); return; } const desc=els.description.value.trim(); const due=els.due.value || null; stateManager.add({ title, description:desc, due }); currentPage=1; els.form.reset(); els.title.focus(); rerender(); }

  function init(){
    // Collect elements
    els.form=q('todo-form'); els.title=q('title'); els.description=q('description'); els.due=q('due'); els.list=q('todo-list'); els.empty=q('empty-message'); els.count=q('count'); els.template=q('todo-item-template'); els.clearCompleted=q('clear-completed'); els.exportBtn=q('export-json'); els.importBtn=q('import-json'); els.importFile=q('import-file'); els.status=q('status'); els.undoBtn=q('undo-btn'); els.themeToggle=q('theme-toggle'); els.sortDue=q('sort-due'); els.pagination=q('pagination'); els.pagePrev=q('page-prev'); els.pageNext=q('page-next'); els.pageInfo=q('page-info'); els.filterRadios=document.querySelectorAll('input[name="filter"]');
    stateManager=new State(loadTodos());
    groupCompletedLast=loadBooleanPref(GROUP_KEY,true);
    if(stateManager.todos.length>1){ const prevOrder=stateManager.todos.map(t=>t.id).join('|'); const sorted=stateManager.todos.slice().sort((a,b)=> b.createdAt - a.createdAt); if(sorted.map(t=>t.id).join('|')!==prevOrder){ stateManager.replaceAll(sorted, ACTION.INITIAL_REORDER); } }
    loadTheme();
    initEvents();
    rerender();
    const addBtn=document.getElementById('add-btn'); if(addBtn) addBtn.disabled=!els.title.value.trim();
    document.body.dataset.todoBoot='legacy';
    console.log('[BeastTODO] legacy fallback initialized');
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
  window.BeastTodoState = ()=> stateManager && stateManager.todos;
})();
