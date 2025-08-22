/* Beast TODO App - Vanilla JS */
(function() {
  'use strict';

  /** Data Model **/
  /** @typedef {{ id: string, title: string, description: string, completed: boolean, createdAt: number, updatedAt: number }} Todo */
  const STORAGE_KEY = 'beast_todos_v1';
  let todos = [];
  let currentFilter = 'all'; // all | active | completed
  let dragSrcEl = null;

  const els = {
    form: document.getElementById('todo-form'),
    title: document.getElementById('title'),
    description: document.getElementById('description'),
    list: document.getElementById('todo-list'),
    empty: document.getElementById('empty-message'),
    count: document.getElementById('count'),
    filterRadios: document.querySelectorAll('input[name="filter"]'),
  template: document.getElementById('todo-item-template'),
  clearCompleted: document.getElementById('clear-completed'),
  exportBtn: document.getElementById('export-json'),
  importBtn: document.getElementById('import-json'),
  importFile: document.getElementById('import-file'),
  status: document.getElementById('status')
  };

  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) todos = parsed;
      }
    } catch (e) {
      console.warn('Failed to load todos', e);
    }
  }
  function persist() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(todos)); } catch(e) { console.warn('Persist error', e); }
  }

  function addTodo(title, description) {
    const now = Date.now();
    const todo = { id: crypto.randomUUID(), title: title.trim(), description: description.trim(), completed: false, createdAt: now, updatedAt: now };
    todos.push(todo);
    persist();
    return todo;
  }

  function updateTodo(id, data) {
    const idx = todos.findIndex(t => t.id === id);
    if (idx === -1) return;
    todos[idx] = { ...todos[idx], ...data, updatedAt: Date.now() };
    persist();
  }

  function deleteTodo(id) {
    todos = todos.filter(t => t.id !== id);
    persist();
  }

  function moveTodo(fromIndex, toIndex) {
    if (toIndex < 0 || toIndex >= todos.length) return;
    const [item] = todos.splice(fromIndex, 1);
    todos.splice(toIndex, 0, item);
    persist();
  }

  function setFilter(filter) { currentFilter = filter; renderList(); }

  function filteredTodos() {
    switch (currentFilter) {
      case 'active': return todos.filter(t => !t.completed);
      case 'completed': return todos.filter(t => t.completed);
      default: return todos;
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

  function renderList() {
    const list = els.list;
    list.innerHTML = '';
    const data = filteredTodos();
    if (!data.length) {
      els.empty.hidden = false;
    } else {
      els.empty.hidden = true;
    }

    data.forEach(todo => {
      const li = els.template.content.firstElementChild.cloneNode(true);
      li.dataset.id = todo.id;
      if (todo.completed) li.classList.add('completed');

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

      editBtn.addEventListener('click', () => enterEdit());
      editBtn.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); enterEdit(); } });

      function enterEdit() {
        editTitle.value = todo.title;
        editDescription.value = todo.description;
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
        updateTodo(todo.id, { title: newTitle, description: editDescription.value.trim() });
        renderList();
        updateCount();
      });
      cancelBtn.addEventListener('click', () => exitEdit());

      deleteBtn.addEventListener('click', () => {
        if (confirm('Delete this task?')) {
          deleteTodo(todo.id);
          renderList();
          updateCount();
        }
      });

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

      // Drag & Drop
      dragHandle.addEventListener('keydown', e => {
        const index = todos.findIndex(t => t.id === todo.id);
        if (e.key === 'ArrowUp') { e.preventDefault(); moveTodo(index, index - 1); renderList(); }
        else if (e.key === 'ArrowDown') { e.preventDefault(); moveTodo(index, index + 1); renderList(); }
        else if (e.key === ' ') { e.preventDefault(); dragHandle.setAttribute('aria-grabbed', dragHandle.getAttribute('aria-grabbed')==='true' ? 'false':'true'); }
      });

      li.addEventListener('dragstart', e => {
        dragSrcEl = li;
        li.classList.add('dragging');
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', todo.id);
      });
      li.addEventListener('dragend', () => {
        li.classList.remove('dragging');
        list.querySelectorAll('.over').forEach(el => el.classList.remove('over'));
      });
      li.addEventListener('dragover', e => {
        e.preventDefault();
        if (li === dragSrcEl) return;
        li.classList.add('over');
        e.dataTransfer.dropEffect = 'move';
      });
      li.addEventListener('dragleave', () => li.classList.remove('over'));
      li.addEventListener('drop', e => {
        e.preventDefault();
        li.classList.remove('over');
        const fromId = e.dataTransfer.getData('text/plain');
        if (fromId === todo.id) return;
        const fromIndex = todos.findIndex(t => t.id === fromId);
        const toIndex = todos.findIndex(t => t.id === todo.id);
        moveTodo(fromIndex, toIndex);
        renderList();
      });

      list.appendChild(li);
    });

    updateCount();
  }

  function handleSubmit(e) {
    e.preventDefault();
    const title = els.title.value.trim();
    const desc = els.description.value.trim();
    if (!title) { els.title.focus(); return; }
    const todo = addTodo(title, desc);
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
    initFilters();
    els.form.addEventListener('submit', handleSubmit);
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
        todos = todos.filter(t => !t.completed);
        persist();
        renderList();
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
          const valid = data.filter(item => item && typeof item.title === 'string');
          const now = Date.now();
          // Normalize
          todos = valid.map(v => ({
            id: v.id && typeof v.id === 'string' ? v.id : crypto.randomUUID(),
            title: String(v.title).trim().slice(0,200) || 'Untitled',
            description: v.description ? String(v.description).slice(0,500) : '',
            completed: !!v.completed,
            createdAt: typeof v.createdAt === 'number' ? v.createdAt : now,
            updatedAt: typeof v.updatedAt === 'number' ? v.updatedAt : now
          }));
          persist();
          renderList();
          setStatus('Imported tasks');
        } catch(err) {
          console.error(err);
          setStatus('Import failed');
        } finally {
          els.importFile.value = '';
        }
      };
      reader.readAsText(file);
    });
    renderList();
    updateCount();
  }

  document.addEventListener('DOMContentLoaded', init);
})();
