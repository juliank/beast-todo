# Beast TODO

A minimal, accessible, offline-first TODO list implemented with only vanilla HTML, CSS, and JavaScript. No build step or dependencies. Just open `index.html`.

## Features
- Add tasks (title required, optional description)
- Edit tasks inline
- Mark complete / incomplete
- Delete tasks (with confirmation)
- Filter: All / Active / Done
- Reorder via drag & drop or keyboard (All view only) using Move buttons or arrow keys on the handle
- Bulk clear completed
- Export / Import tasks (JSON)
- Persistent using `localStorage`
- Undo for add, edit, delete, reorder (full order restoration), clear-completed, and import (button or Ctrl+Z / Cmd+Z)
- Theme toggle (light/dark) with persistence + system default fallback
- Accessible: semantic HTML, ARIA labels, improved announcements, keyboard navigation, optional grouping of completed tasks
- Responsive + supports light/dark mode via `prefers-color-scheme`

## Usage
Open `index.html` directly in any modern browser.

## Keyboard Tips
- Focus drag handle then Arrow Up / Arrow Down to reorder
- Enter on Edit button to switch to edit mode
- Esc (browser default) or Cancel button to abort editing
- Press Enter in description (without Shift) to quickly add task
- Ctrl+Z / Cmd+Z to undo last change

## Data Storage
All data stays in your browser's `localStorage` under key `beast_todos_v1`.

## Ordering & Grouping
- Newest tasks appear at the top.
- Optional "Group Done Last" toggle (default on) keeps completed items after active ones.
- Reordering is available only in the All view for consistency.

## Import Constraints
- JSON array only; invalid entries skipped.
- Titles trimmed to 200 chars; descriptions to 500.
- Max 5000 tasks per import; duplicate IDs regenerated.
- Due dates must be `YYYY-MM-DD` valid calendar dates.

## Undo Notes
- Undo stack capped at 200 actions.
- Reorder undo restores the exact previous order snapshot.

## Accessibility Notes
- Drag handle announces movement via status region.
- List itself is not aria-live to reduce noise; status updates summarize changes.

## Browser Support
- Modern evergreen browsers. Fallback UUID generator provided if `crypto.randomUUID` missing.

## License
MIT
