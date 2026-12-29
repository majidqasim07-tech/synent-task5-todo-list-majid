# To-Do List Web App

Synent Technologies Web Development Internship, Task 5.

**Live demo:** https://majidqasim07-tech.github.io/synent-task5-todo-list-majid/

## Features

- Add, edit, complete and delete tasks, with undo after deleting
- Separate Pending and Completed lists, plus All / Pending / Completed filters
- Validation for empty, over-long (120 characters) and duplicate pending tasks
- Empty states that say what to do next
- Tasks saved in `localStorage`, and kept in step across tabs
- Responsive layout, keyboard support, visible focus and screen reader announcements

## Run locally

No build step or dependencies. Open `index.html` in a browser.

## Test

```bash
node --test tests/tasks.test.js
```

## Files

| File | Purpose |
| --- | --- |
| `index.html` | Page structure |
| `styles.css` | Responsive styling |
| `tasks.js` | Task logic and validation |
| `app.js` | Rendering, events and storage |
| `tests/tasks.test.js` | Unit tests |

Tasks stay in the browser you use; they are not synced between devices.
