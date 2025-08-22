# Beast TODO

A minimal, accessible, offline-first TODO list implemented with only vanilla HTML, CSS, and JavaScript. No build step or dependencies. Just open `index.html`.

## Features
- Add tasks (title required, optional description)
- Edit tasks inline
- Mark complete / incomplete
- Delete tasks (with confirmation)
- Filter: All / Active / Done
- Reorder via drag & drop or keyboard (Move ↑ / Move ↓ buttons or arrow keys on drag handle)
- Bulk clear completed
- Export / Import tasks (JSON)
- Persistent using `localStorage`
- Accessible: semantic HTML, ARIA labels, focus states, keyboard navigation
- Responsive + supports light/dark mode via `prefers-color-scheme`

## Usage
Open `index.html` directly in any modern browser.

## Keyboard Tips
- Focus drag handle then Arrow Up / Arrow Down to reorder
- Enter on Edit button to switch to edit mode
- Esc (browser default) or Cancel button to abort editing
- Press Enter in description (without Shift) to quickly add task

## Data Storage
All data stays in your browser's `localStorage` under key `beast_todos_v1`.

## License
MIT
