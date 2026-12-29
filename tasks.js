/* Pure task logic with no DOM access, shared by the app and the tests. */
(function (root) {
  'use strict';

  const MAX_LENGTH = 120;
  const clean = (text) => String(text).trim().replace(/\s+/g, ' ');

  /** Returns an error message, or an empty string when the title is valid. */
  function validate(text, tasks, ignoreId) {
    const title = clean(text);
    if (!title) return 'Enter a task before saving.';
    if (title.length > MAX_LENGTH) {
      return `Keep the task to ${MAX_LENGTH} characters or fewer (now ${title.length}).`;
    }
    const duplicate = tasks.some((task) => !task.completed && task.id !== ignoreId &&
      task.title.toLowerCase() === title.toLowerCase());
    return duplicate ? 'That task is already on your pending list.' : '';
  }

  const add = (tasks, text, id) => [{ id, title: clean(text), completed: false }, ...tasks];
  const edit = (tasks, id, text) => tasks.map((t) => (t.id === id ? { ...t, title: clean(text) } : t));
  const toggle = (tasks, id) => tasks.map((t) => (t.id === id ? { ...t, completed: !t.completed } : t));
  const remove = (tasks, id) => tasks.filter((t) => t.id !== id);

  /** Reads saved JSON, dropping anything that is not a well-formed task. */
  function parse(json) {
    try {
      const data = JSON.parse(json);
      if (!Array.isArray(data)) return [];
      return data.filter((t) => t && typeof t.id === 'string' &&
        typeof t.title === 'string' && clean(t.title) && typeof t.completed === 'boolean');
    } catch {
      return [];
    }
  }

  const api = { MAX_LENGTH, validate, add, edit, toggle, remove, parse };
  if (typeof module !== 'undefined') module.exports = api;
  else root.Tasks = api;
})(this);
