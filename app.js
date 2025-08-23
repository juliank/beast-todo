/* Beast TODO App - Vanilla JS (legacy monolith) */
/* eslint-disable no-unused-vars, no-empty */
(function() {
  'use strict';

  /** Data Model **/
  /** @typedef {{ id: string, title: string, description: string, completed: boolean, createdAt: number, updatedAt: number, due?: string|null }} Todo */
  const STORAGE_KEY = 'beast_todos_v1';
  const THEME_KEY = 'beast_todos_theme';
  const GROUP_KEY = 'beast_todos_group_completed_last';
  let todos = [];
  let currentFilter = 'all'; // all | active | completed
  let dragSrcEl = null;
  let currentPage = 1;
  let pageSize = 10; // adaptive; recalculated per render
  let lastViewportH = window.innerHeight;
  let lastViewportW = window.innerWidth;
  let cachedSampleHeight = null;
  const history = [];
  const REDO_DISABLED = []; // placeholder if future redo; not used now
  const HISTORY_LIMIT = 200;
  let totalPages = 1; // tracked after each render
  let groupCompletedLast = true; // user preference

  function updateUndoState() {
    if (els.undoBtn) {
      els.undoBtn.disabled = history.length === 0;
    }
  }

  function pushHistory(action) {
    if (!action) return;
    history.push(action);
  if (history.length > HISTORY_LIMIT) history.shift();
    updateUndoState();
  }

  const els = {
    form: document.getElementById('todo-form'),
    title: document.getElementById('title'),
    description: document.getElementById('description'),
  due: document.getElementById('due'),
    list: document.getElementById('todo-list'),
    empty: document.getElementById('empty-message'),
    count: document.getElementById('count'),
    filterRadios: document.querySelectorAll('input[name="filter"]'),
  template: document.getElementById('todo-item-template'),
  clearCompleted: document.getElementById('clear-completed'),
  exportBtn: document.getElementById('export-json'),
  importBtn: document.getElementById('import-json'),
  importFile: document.getElementById('import-file'),
  status: document.getElementById('status'),
    undoBtn: document.getElementById('undo-btn')
  };
  els.themeToggle = document.getElementById('theme-toggle');
  els.sortDue = document.getElementById('sort-due');
  els.pagination = document.getElementById('pagination');
  els.pagePrev = document.getElementById('page-prev');
  els.pageNext = document.getElementById('page-next');
  els.pageInfo = document.getElementById('page-info');

  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) todos = parsed;
      }
  const t = localStorage.getItem(THEME_KEY);
  if (t === 'light' || t === 'dark') applyTheme(t, false);
  const g = localStorage.getItem(GROUP_KEY);
  if (g === 'off') groupCompletedLast = false;
    } catch (e) {
      console.warn('Failed to load todos', e);
    }
  }
  function persist() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(todos)); } catch(e) { console.warn('Persist error', e); }
  }

  function applyTheme(mode, animate = true) {
    const body = document.body;
    body.classList.remove('theme-light','theme-dark','theme-transition');
    if (animate) {
      requestAnimationFrame(() => body.classList.add('theme-transition'));
      setTimeout(() => body.classList.remove('theme-transition'), 400);
    }
    if (mode === 'light') body.classList.add('theme-light');
    else if (mode === 'dark') body.classList.add('theme-dark');
    localStorage.setItem(THEME_KEY, mode);
    if (els.themeToggle) {
      els.themeToggle.textContent = mode === 'dark' ? '🌞 Light' : '🌚 Dark';
      els.themeToggle.setAttribute('aria-label', `Switch to ${mode === 'dark' ? 'light':'dark'} theme`);
    }
  }

  function toggleTheme() {
    const current = document.body.classList.contains('theme-dark') ? 'dark'
                   : document.body.classList.contains('theme-light') ? 'light' : null;
    if (!current) {
      // derive from system first
      const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      applyTheme(prefersDark ? 'light' : 'dark');
    } else {
      applyTheme(current === 'dark' ? 'light' : 'dark');
    }
  }

  function uuidv4() {
    if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
    // Polyfill
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
      const r = Math.random()*16|0; // fallback non-cryptographic
      const v = c === 'x' ? r : (r & 0x3 | 0x8);
      return v.toString(16);
    });
  }

  function addTodo(title, description, due) {
    const now = Date.now();
  const todo = { id: uuidv4(), title: title.trim(), description: description.trim(), completed: false, createdAt: now, updatedAt: now, due: due || null };
  // Add new items to the start so they appear at the top of the list
  todos.unshift(todo);
    persist();
  pushHistory({ type: 'add', id: todo.id });
    return todo;
  }

  function updateTodo(id, data) {
    const idx = todos.findIndex(t => t.id === id);
    if (idx === -1) return;
  const prev = { ...todos[idx] };
  const next = { ...todos[idx], ...data };
  const changed = Object.keys(data).some(k => next[k] !== todos[idx][k]);
  if (!changed) return; // no-op
  todos[idx] = { ...next, updatedAt: Date.now() };
  persist();
  pushHistory({ type: 'update', before: prev, after: { ...todos[idx] } });
  }

  function deleteTodo(id) {
  const idx = todos.findIndex(t => t.id === id);
  if (idx === -1) return;
  const removed = todos.splice(idx, 1)[0];
    persist();
  pushHistory({ type: 'delete', todo: removed, index: idx });
  }

  function moveTodo(fromIndex, toIndex) {
    if (toIndex < 0 || toIndex >= todos.length) return;
  if (fromIndex === toIndex) return;
  const prevOrder = todos.map(t => t.id);
  const [item] = todos.splice(fromIndex, 1);
  todos.splice(toIndex, 0, item);
  persist();
  pushHistory({ type: 'reorder', prevOrder, nextOrder: todos.map(t => t.id) });
  }

  function setFilter(filter) { currentFilter = filter; currentPage = 1; renderList(); }

  function filteredTodos() {
    let arr;
    switch (currentFilter) {
      case 'active': arr = todos.filter(t => !t.completed); break;
      case 'completed': arr = todos.filter(t => t.completed); break;
      default: arr = todos.slice();
    }
    if (groupCompletedLast && currentFilter === 'all') {
      const active = [];
      const done = [];
      for (const t of arr) (t.completed ? done : active).push(t);
      arr = active.concat(done);
    }
    return arr;
  }

  function computePageSize(data) {
    try {
      const listTop = els.list.getBoundingClientRect().top;
      const footer = document.querySelector('.app-footer');
      const footerH = footer ? footer.getBoundingClientRect().height : 0;
      const paginationReserve = 40; // assume pagination height
      const available = Math.max(120, window.innerHeight - listTop - footerH - paginationReserve - 24);
      let sampleHeight = cachedSampleHeight || 70;
      if (!cachedSampleHeight && data.length) {
        const probe = els.template.content.firstElementChild.cloneNode(true);
        probe.style.visibility = 'hidden';
        probe.style.position = 'absolute';
        probe.querySelector('[data-field="title"]').textContent = 'Sample';
        const desc = probe.querySelector('[data-field="description"]');
        if (desc) desc.textContent = 'Sample';
        els.list.appendChild(probe);
        sampleHeight = probe.getBoundingClientRect().height || sampleHeight;
        els.list.removeChild(probe);
        cachedSampleHeight = sampleHeight;
      }
      pageSize = Math.max(1, Math.floor(available / sampleHeight));
    } catch (e) {
      pageSize = 10;
    }
  }

  function updateCount() {
    const active = todos.filter(t => !t.completed).length;
    els.count.textContent = `${active} item${active!==1?'s':''} left`;
  }

  function setStatus(msg) {
    if (!els.status) return;
    els.status.textContent = msg;
    if (msg) {
      clearTimeout(setStatus._t);
      setStatus._t = setTimeout(() => { els.status.textContent = ''; }, 4000);
    }
  }

  function announce(msg) { setStatus(msg); }

  function undo() {
    const action = history.pop();
    if (!action) return;
    switch(action.type) {
      case 'add': {
        const idx = todos.findIndex(t => t.id === action.id);
        if (idx !== -1) todos.splice(idx,1);
        persist();
        setStatus('Undid add');
        break;
      }
      case 'delete': {
        todos.splice(action.index, 0, action.todo);
        persist();
        setStatus('Undid delete');
        break;
      }
      case 'update': {
        const idx = todos.findIndex(t => t.id === action.after.id);
        if (idx !== -1) {
          todos[idx] = action.before;
          persist();
          setStatus('Undid edit');
        }
        break;
      }
      case 'reorder': {
        if (Array.isArray(action.prevOrder)) {
          const byId = new Map(todos.map(t => [t.id, t]));
          const restored = [];
          for (const id of action.prevOrder) {
            if (byId.has(id)) restored.push(byId.get(id));
            byId.delete(id);
          }
            // append any new tasks created after reorder (edge case)
          for (const remaining of byId.values()) restored.push(remaining);
          todos = restored;
          persist();
          setStatus('Undid reorder');
        }
        break;
      }
      case 'clearCompleted': {
        todos = action.prev;
        persist();
        setStatus('Undid clear completed');
        break;
      }
      case 'import': {
        todos = action.prev;
        persist();
        setStatus('Undid import');
        break;
      }
      default: break;
    }
    updateUndoState();
    renderList();
    updateCount();
  }

  function renderList() {
    const list = els.list;
    list.innerHTML = '';
  const data = filteredTodos();
  computePageSize(data);
  const totalItems = data.length;
  totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  if (currentPage > totalPages) currentPage = totalPages;
  const start = (currentPage - 1) * pageSize;
  const pageItems = data.slice(start, start + pageSize);
    if (!data.length) {
      els.empty.hidden = false;
    } else {
      els.empty.hidden = true;
    }

    pageItems.forEach(todo => {
      const li = els.template.content.firstElementChild.cloneNode(true);
      li.dataset.id = todo.id;
      if (todo.completed) li.classList.add('completed');
  const reorderDisabled = currentFilter !== 'all';

      const checkbox = li.querySelector('.toggle');
      checkbox.checked = !!todo.completed;
      checkbox.addEventListener('change', () => {
        updateTodo(todo.id, { completed: checkbox.checked });
        renderList();
        updateCount();
      });

      // Display fields
      li.querySelector('[data-field="title"]').textContent = todo.title;
      const descEl = li.querySelector('[data-field="description"]');
      descEl.textContent = todo.description;
      descEl.hidden = !todo.description;
      const createdEl = li.querySelector('[data-field="created"]');
      if (createdEl) {
        const createdDate = new Date(todo.createdAt);
        createdEl.textContent = createdDate.toLocaleString([], { dateStyle: 'short', timeStyle: 'short' });
      }
      const dueEl = li.querySelector('[data-field="due"]');
      if (dueEl) {
        if (todo.due) {
          const dueDate = new Date(todo.due + 'T00:00:00Z');
          const today = new Date();
          const todayUTC = Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate());
          const dueUTC = Date.UTC(dueDate.getUTCFullYear(), dueDate.getUTCMonth(), dueDate.getUTCDate());
          const overdue = dueUTC < todayUTC && !todo.completed;
          dueEl.textContent = 'Due ' + dueDate.toLocaleDateString();
          dueEl.classList.toggle('overdue', overdue);
        } else {
          dueEl.textContent = '';
        }
      }

      // Edit logic
      const editBtn = li.querySelector('button.edit');
      const deleteBtn = li.querySelector('button.delete');
      const moveUpBtn = li.querySelector('button.move-up');
      const moveDownBtn = li.querySelector('button.move-down');
      const dragHandle = li.querySelector('.drag-handle');
      const editForm = li.querySelector('.edit-form');
      const viewMode = li.querySelector('.view-mode');
      const editTitle = li.querySelector('.edit-title');
      const editDescription = li.querySelector('.edit-description');
  const saveBtn = li.querySelector('.save');
      const cancelBtn = li.querySelector('.cancel');
  const editDue = li.querySelector('.edit-due');

      editBtn.addEventListener('click', () => enterEdit());
      editBtn.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); enterEdit(); } });

      function enterEdit() {
        editTitle.value = todo.title;
        editDescription.value = todo.description;
  if (editDue) editDue.value = todo.due || '';
        editForm.hidden = false;
        viewMode.hidden = true;
        editTitle.focus();
      }
      function exitEdit() {
        editForm.hidden = true;
        viewMode.hidden = false;
        editBtn.focus();
      }

      editForm.addEventListener('submit', e => {
        e.preventDefault();
        const newTitle = editTitle.value.trim();
        if (!newTitle) { editTitle.focus(); return; }
  updateTodo(todo.id, { title: newTitle, description: editDescription.value.trim(), due: editDue ? (editDue.value || null) : todo.due });
        renderList();
        updateCount();
        // After re-render, focus edit button of same item
        const liNew = [...els.list.children].find(li2 => li2.dataset.id === todo.id);
        if (liNew) {
          const btn = liNew.querySelector('button.edit');
          if (btn) btn.focus();
        }
      });
      cancelBtn.addEventListener('click', () => exitEdit());
  cancelBtn.addEventListener('click', () => announce('Edit cancelled'));

      deleteBtn.addEventListener('click', () => {
        if (confirm('Delete this task?')) {
          deleteTodo(todo.id);
          renderList();
          updateCount();
        }
      });

      if (!reorderDisabled) {
        moveUpBtn.addEventListener('click', () => {
          const index = todos.findIndex(t => t.id === todo.id);
          moveTodo(index, index - 1);
          renderList();
        });
        moveDownBtn.addEventListener('click', () => {
          const index = todos.findIndex(t => t.id === todo.id);
          moveTodo(index, index + 1);
          renderList();
        });
      } else {
        moveUpBtn.hidden = true;
        moveDownBtn.hidden = true;
      }

      // Drag & Drop
  if (!reorderDisabled) {
        dragHandle.addEventListener('keydown', e => {
        const index = todos.findIndex(t => t.id === todo.id);
        if (e.key === 'ArrowUp') { e.preventDefault(); moveTodo(index, index - 1); renderList(); }
        else if (e.key === 'ArrowDown') { e.preventDefault(); moveTodo(index, index + 1); renderList(); }
        else if (e.key === ' ') { e.preventDefault(); dragHandle.setAttribute('aria-grabbed', dragHandle.getAttribute('aria-grabbed')==='true' ? 'false':'true'); }
        });
      } else {
        dragHandle.hidden = true;
      }

  if (!reorderDisabled) li.addEventListener('dragstart', e => {
        dragSrcEl = li;
        li.classList.add('dragging');
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', todo.id);
      });
  if (!reorderDisabled) li.addEventListener('dragend', () => {
        li.classList.remove('dragging');
        list.querySelectorAll('.over').forEach(el => el.classList.remove('over'));
      });
  if (!reorderDisabled) li.addEventListener('dragover', e => {
        e.preventDefault();
        if (li === dragSrcEl) return;
        li.classList.add('over');
        e.dataTransfer.dropEffect = 'move';
      });
  if (!reorderDisabled) li.addEventListener('dragleave', () => li.classList.remove('over'));
      if (!reorderDisabled) li.addEventListener('drop', e => {
        e.preventDefault();
        li.classList.remove('over');
        const fromId = e.dataTransfer.getData('text/plain');
        if (fromId === todo.id) return;
        const fromIndex = todos.findIndex(t => t.id === fromId);
        const toIndex = todos.findIndex(t => t.id === todo.id);
        moveTodo(fromIndex, toIndex);
        renderList();
        announce('Item moved');
      });

      list.appendChild(li);
    });
  // Pagination UI handled after pageItems rendering in new variable-height system (will be updated in later patch section)
    updateCount();
    // Update pagination controls & info
    updatePagination({ totalItems, pageItemsCount: pageItems.length });
  }

  function updatePagination(meta) {
    if (!els.pagination) return;
    const { totalItems, pageItemsCount } = meta;
    const showPagination = totalPages > 1; // simplified logic
    els.pagination.hidden = !showPagination;
    if (els.pageInfo) {
      const startIdx = (currentPage - 1) * pageSize + 1;
      const endIdx = startIdx + pageItemsCount - 1;
  els.pageInfo.textContent = `Page ${currentPage}/${totalPages} (${startIdx}-${endIdx} of ${totalItems})`;
    }
    if (els.pagePrev) {
      const dis = currentPage <= 1;
      els.pagePrev.disabled = dis;
      els.pagePrev.setAttribute('aria-disabled', dis);
    }
    if (els.pageNext) {
      const dis = currentPage >= totalPages;
      els.pageNext.disabled = dis;
      els.pageNext.setAttribute('aria-disabled', dis);
    }
  }

  function handleSubmit(e) {
    e.preventDefault();
    const title = els.title.value.trim();
    const desc = els.description.value.trim();
  const due = els.due.value || null;
    if (!title) { els.title.focus(); return; }
  const todo = addTodo(title, desc, due);
    // Ensure we show the page containing the new item (always page 1 since we unshift)
    currentPage = 1;
    els.form.reset();
    els.title.focus();
    renderList();
    updateCount();
  }

  function initFilters() {
    els.filterRadios.forEach(radio => {
      radio.addEventListener('change', () => setFilter(radio.value));
    });
  }

  function init() {
    load();
    // One-time reorder existing items so newest appear at top (without forcing ongoing sort each render)
    if (todos.length > 1) {
      const prevOrder = todos.map(t => t.id).join('|');
      const sorted = todos.slice().sort((a,b) => b.createdAt - a.createdAt);
      const newOrder = sorted.map(t => t.id).join('|');
      if (newOrder !== prevOrder) {
        const prev = todos.slice();
        todos = sorted;
        persist();
        pushHistory({ type: 'import', prev }); // allow undo to restore prior ordering
      }
    }
    initFilters();
    els.form.addEventListener('submit', handleSubmit);
    // Enable/disable Add button based on title presence
    const addBtn = document.getElementById('add-btn');
    if (addBtn) {
      function syncAddBtn() { addBtn.disabled = !els.title.value.trim(); }
      els.title.addEventListener('input', syncAddBtn);
      syncAddBtn();
    }
    // Enter shortcut when description focused and title empty
    els.description.addEventListener('keydown', e => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        handleSubmit(new Event('submit', { cancelable: true }));
      }
    });

    // Bulk: clear completed
    els.clearCompleted.addEventListener('click', () => {
      const completed = todos.filter(t => t.completed).length;
      if (!completed) { setStatus('No completed tasks to clear'); return; }
      if (confirm(`Clear ${completed} completed task${completed!==1?'s':''}?`)) {
  const prev = todos.slice();
  todos = todos.filter(t => !t.completed);
        persist();
        renderList();
  pushHistory({ type: 'clearCompleted', prev });
  setStatus('Cleared completed tasks');
      }
    });

    // Export JSON
    els.exportBtn.addEventListener('click', () => {
      const blob = new Blob([JSON.stringify(todos, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url; a.download = 'todos-export.json';
      document.body.appendChild(a); a.click(); a.remove();
      URL.revokeObjectURL(url);
      setStatus('Exported JSON');
    });

    // Import JSON
    els.importBtn.addEventListener('click', () => {
      els.importFile.click();
    });
    els.importFile.addEventListener('change', () => {
      const file = els.importFile.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = e => {
        try {
          const data = JSON.parse(e.target.result);
          if (!Array.isArray(data)) throw new Error('Invalid data');
          const MAX_ITEMS = 5000;
          const seen = new Set();
          const valid = [];
          for (const item of data) {
            if (!item || typeof item.title !== 'string') continue;
            let id = (item.id && typeof item.id === 'string') ? item.id : null;
            if (!id || seen.has(id)) id = uuidv4();
            seen.add(id);
            valid.push({ ...item, id });
            if (valid.length >= MAX_ITEMS) break;
          }
          const now = Date.now();
          // Normalize
          const prev = todos.slice();
          todos = valid.map(v => ({
            id: v.id && typeof v.id === 'string' ? v.id : uuidv4(),
            title: String(v.title).trim().slice(0,200) || 'Untitled',
            description: v.description ? String(v.description).slice(0,500) : '',
            completed: !!v.completed,
            createdAt: typeof v.createdAt === 'number' ? v.createdAt : now,
            updatedAt: typeof v.updatedAt === 'number' ? v.updatedAt : now,
            due: (typeof v.due === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v.due) && !isNaN(new Date(v.due + 'T00:00:00').getTime())) ? v.due : null
          }));
          persist();
          renderList();
          pushHistory({ type: 'import', prev });
          setStatus(`Imported ${todos.length} task${todos.length!==1?'s':''}`);
        } catch(err) {
          console.error(err);
          setStatus('Import failed');
        } finally {
          els.importFile.value = '';
        }
      };
      reader.readAsText(file);
    });
    if (els.sortDue) {
      els.sortDue.addEventListener('click', () => {
        const prev = todos.slice();
        todos.sort((a,b) => {
          if (!a.due && !b.due) return a.createdAt - b.createdAt; // stable-ish
          if (!a.due) return 1;
          if (!b.due) return -1;
          if (a.due === b.due) return a.createdAt - b.createdAt;
          return a.due.localeCompare(b.due);
        });
        persist();
        renderList();
        pushHistory({ type: 'import', prev }); // reuse import undo semantics (restores full list order)
        setStatus('Sorted by due date');
      });
    }
    if (els.pagination) {
      els.pagePrev.addEventListener('click', () => { if (currentPage>1) { currentPage--; renderList(); } });
  els.pageNext.addEventListener('click', () => { if (currentPage < totalPages) { currentPage++; renderList(); } });
    }
    let resizeTO;
    window.addEventListener('resize', () => {
      if (window.innerHeight === lastViewportH) return;
      lastViewportH = window.innerHeight;
      clearTimeout(resizeTO);
      resizeTO = setTimeout(() => { currentPage = 1; renderList(); }, 120);
    });
    window.addEventListener('resize', () => {
      if (Math.abs(window.innerWidth - lastViewportW) > 80) {
        lastViewportW = window.innerWidth;
        cachedSampleHeight = null; // invalidate on major width change
      }
    });
    // Undo button
    els.undoBtn.addEventListener('click', undo);
    document.addEventListener('keydown', e => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        undo();
      }
    });
    if (els.themeToggle) {
      els.themeToggle.addEventListener('click', toggleTheme);
      // If no stored theme, set initial button label based on system
      if (!localStorage.getItem(THEME_KEY)) {
        const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
        els.themeToggle.textContent = prefersDark ? '🌞 Light' : '🌚 Dark';
        els.themeToggle.setAttribute('aria-label', `Switch to ${prefersDark ? 'light':'dark'} theme`);
      }
    }
    const groupingBtn = document.getElementById('toggle-grouping');
    if (groupingBtn) {
      function syncGroupingBtn() {
        groupingBtn.setAttribute('aria-pressed', groupCompletedLast ? 'true':'false');
        groupingBtn.textContent = `Group Done Last: ${groupCompletedLast ? 'On':'Off'}`;
      }
      syncGroupingBtn();
      groupingBtn.addEventListener('click', () => {
        groupCompletedLast = !groupCompletedLast;
        localStorage.setItem(GROUP_KEY, groupCompletedLast ? 'on':'off');
        syncGroupingBtn();
        renderList();
        setStatus(groupCompletedLast ? 'Completed grouped last' : 'Grouping off');
      });
    }
    renderList();
    updateCount();
    updateUndoState();
  }

  document.addEventListener('DOMContentLoaded', init);
})();
