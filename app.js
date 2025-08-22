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
    template: document.getElementById('todo-item-template')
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
    renderList();
    updateCount();
  }

  document.addEventListener('DOMContentLoaded', init);
})();
