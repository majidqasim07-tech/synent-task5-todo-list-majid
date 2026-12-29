(function () {
  'use strict';

  const KEY = 'synent-todo-tasks';
  const $ = (selector) => document.querySelector(selector);
  const input = $('#new-task');
  const lists = $('#lists');

  let tasks = load();
  let filter = 'all';
  let editing = null; // { id, draft, error }
  let deleted = null; // { task, index }
  let toastTimer;

  function load() {
    try {
      return Tasks.parse(localStorage.getItem(KEY));
    } catch {
      return [];
    }
  }

  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify(tasks));
      $('#storage-warning').textContent = '';
    } catch {
      $('#storage-warning').textContent =
        'Your browser blocked saving, so changes will be lost on refresh.';
    }
  }

  /** Creates an element. User text is only ever set as text, never as HTML. */
  function el(tag, props = {}, ...children) {
    const node = Object.assign(document.createElement(tag), props);
    node.append(...children);
    return node;
  }

  function button(text, action, title, className = '') {
    const node = el('button', { type: 'button', textContent: text, className });
    node.dataset.action = action;
    if (title) node.setAttribute('aria-label', `${text} task: ${title}`);
    return node;
  }

  function taskItem(task) {
    const item = el('li', { className: task.completed ? 'done' : '' });
    item.dataset.id = task.id;

    if (editing && editing.id === task.id) {
      const field = el('input', { type: 'text', value: editing.draft });
      field.setAttribute('aria-label', 'Edit task');
      field.setAttribute('aria-invalid', String(Boolean(editing.error)));
      const form = el('form', { className: 'edit-form', noValidate: true }, field,
        el('button', { type: 'submit', textContent: 'Save', className: 'primary' }),
        button('Cancel', 'cancel'),
        el('p', { className: 'error', textContent: editing.error }));
      form.querySelector('.error').setAttribute('role', 'alert');
      item.append(form);
      return item;
    }

    const box = el('input', { type: 'checkbox', checked: task.completed });
    item.append(
      el('label', { className: 'task-label' }, box, el('span', { textContent: task.title })),
      el('div', { className: 'actions' },
        button('Edit', 'edit', task.title),
        button('Delete', 'delete', task.title, 'delete')));
    return item;
  }

  function section(heading, items, emptyText) {
    return el('section', {},
      el('h2', { textContent: `${heading} (${items.length})` }),
      items.length
        ? el('ul', {}, ...items.map(taskItem))
        : el('p', { className: 'empty', textContent: emptyText }));
  }

  function render() {
    const pending = tasks.filter((t) => !t.completed);
    const completed = tasks.filter((t) => t.completed);
    const counts = { all: tasks.length, pending: pending.length, completed: completed.length };

    $('#summary').textContent = tasks.length
      ? `${completed.length} of ${tasks.length} completed`
      : 'Nothing on your list yet';

    document.querySelectorAll('[data-filter]').forEach((b) => {
      b.setAttribute('aria-pressed', String(b.dataset.filter === filter));
      b.querySelector('span').textContent = `(${counts[b.dataset.filter]})`;
    });

    const views = [];
    if (!tasks.length) {
      views.push(el('p', { className: 'empty', textContent: 'No tasks yet. Type one above and select Add task.' }));
    } else {
      if (filter !== 'completed') {
        views.push(section('Pending', pending, 'All caught up. No pending tasks.'));
      }
      if (filter !== 'pending') {
        views.push(section('Completed', completed, 'No completed tasks yet. Tick a task when you finish it.'));
      }
    }
    lists.replaceChildren(...views);
  }

  const announce = (message) => { $('#announcer').textContent = message; };

  function commit(next, message) {
    tasks = next;
    save();
    render();
    announce(message);
  }

  /** Keeps keyboard focus in a sensible place after the list is rebuilt. */
  function focusTask(id, selector) {
    const target = lists.querySelector(`li[data-id="${CSS.escape(id)}"] ${selector}`);
    (target || input).focus();
  }

  function showError(message) {
    $('#add-error').textContent = message;
    input.setAttribute('aria-invalid', String(Boolean(message)));
  }

  $('#add-form').addEventListener('submit', (event) => {
    event.preventDefault();
    const error = Tasks.validate(input.value, tasks);
    showError(error);
    if (error) return input.focus();

    const id = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
    if (filter === 'completed') filter = 'all'; // so the new task is visible
    commit(Tasks.add(tasks, input.value, id), 'Task added.');
    input.value = '';
    input.focus();
  });

  input.addEventListener('input', () => showError(''));

  $('.filters').addEventListener('click', (event) => {
    const target = event.target.closest('[data-filter]');
    if (!target) return;
    filter = target.dataset.filter;
    editing = null;
    render();
  });

  lists.addEventListener('change', (event) => {
    if (event.target.type !== 'checkbox') return;
    const { id } = event.target.closest('li').dataset;
    const done = event.target.checked;
    commit(Tasks.toggle(tasks, id), done ? 'Task completed.' : 'Task moved to pending.');
    focusTask(id, 'input');
  });

  lists.addEventListener('click', (event) => {
    const target = event.target.closest('[data-action]');
    if (!target) return;
    const { id } = target.closest('li').dataset;
    const { action } = target.dataset;

    if (action === 'edit') {
      editing = { id, draft: tasks.find((t) => t.id === id).title, error: '' };
      render();
      focusTask(id, 'input');
    } else if (action === 'cancel') {
      cancelEdit();
    } else if (action === 'delete') {
      const index = tasks.findIndex((t) => t.id === id);
      deleted = { task: tasks[index], index };
      commit(Tasks.remove(tasks, id), 'Task deleted. Undo is available.');
      $('#toast').hidden = false;
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => { $('#toast').hidden = true; }, 8000);
      $('#undo').focus();
    }
  });

  function cancelEdit() {
    const { id } = editing;
    editing = null;
    render();
    focusTask(id, '[data-action="edit"]');
  }

  lists.addEventListener('input', (event) => {
    if (editing && event.target.closest('.edit-form')) editing.draft = event.target.value;
  });

  lists.addEventListener('keydown', (event) => {
    if (editing && event.key === 'Escape') cancelEdit();
  });

  lists.addEventListener('submit', (event) => {
    event.preventDefault();
    const { id, draft } = editing;
    editing.error = Tasks.validate(draft, tasks, id);
    if (editing.error) {
      render();
      return focusTask(id, 'input');
    }
    editing = null;
    commit(Tasks.edit(tasks, id, draft), 'Task updated.');
    focusTask(id, '[data-action="edit"]');
  });

  $('#undo').addEventListener('click', () => {
    if (!deleted) return;
    const next = [...tasks];
    next.splice(deleted.index, 0, deleted.task);
    const { id } = deleted.task;
    deleted = null;
    $('#toast').hidden = true;
    commit(next, 'Task restored.');
    focusTask(id, 'input');
  });

  // Stay in step when the list changes in another tab.
  window.addEventListener('storage', (event) => {
    if (event.key !== KEY && event.key !== null) return;
    tasks = load();
    deleted = null;
    $('#toast').hidden = true;
    if (editing && !tasks.some((t) => t.id === editing.id)) editing = null;
    render();
  });

  render();
})();
