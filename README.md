# Beast TODO

_Editors note: This whole repository is created simply for testing agent coding in VS Code, using Burke Holland's [Beast Mode](https://gist.github.com/burkeholland/88af0249c4b6aff3820bf37898c8bacf#file-beastmode-install-md) ([v3.1](https://gist.githubusercontent.com/burkeholland/88af0249c4b6aff3820bf37898c8bacf/raw/f2bf4380b2dd886f1344544f8125c5ea10854a9c/beastmode3.1.chatmode.md) at the time of writing). This single paragraph is the only thing I've written myself in this repository. The chat leading up to this can be seen in CHAT.md (updated per commit 530b945)._

A minimal, accessible, offline-first TODO list implemented with only vanilla HTML, CSS, and JavaScript.

## Quick Start
1. (Recommended) Serve over a tiny local HTTP server so ES modules work everywhere:
	- Python 3: `python -m http.server 8000` then visit http://localhost:8000/
	- Node (npx): `npx http-server -p 8000` then visit http://localhost:8000/
	- PowerShell (Win 10+): `Start-Process powershell -ArgumentList '-NoP','-Command','Start-Process http://localhost:8000; python -m http.server 8000'`
2. Or just double‑click `index.html`. Modern Chromium browsers usually allow module loading via `file://`; Firefox blocks cross-module `file://` imports.
3. If opening directly and modules fail (nothing renders), the page auto-loads a `legacy.js` fallback bundle after ~700ms or immediately if you append `?legacy=1` to the URL.

The legacy bundle replicates all current features in a single script (non-module) so it runs in restrictive `file://` contexts.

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
Option A (best): Run a local server (see Quick Start) and open `http://localhost:8000/`.

Option B: Open `index.html` directly. If you see an empty page, force fallback with `index.html?legacy=1`.

You can explicitly verify which mode loaded: open DevTools console and look for `[BeastTODO] init complete` (module) or `legacy fallback initialized` (legacy).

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
- ES Module build (default) + automatic non-module legacy fallback (`legacy.js`).
- Force legacy mode with the `?legacy=1` query parameter if needed.

## Fallback Logic
`index.html` loads `main.js` as a module. A small inline script then:
1. Checks for a `?legacy=1` query → loads `legacy.js` immediately.
2. Feature-detects dynamic import; if missing → loads legacy.
3. Waits ~700ms for the module build to set `data-todo-boot` on `<body>`; if absent → loads legacy.

This ensures the app stays usable when strict `file://` policies (notably Firefox) block module subresource requests.

## Development
### Linting
ESLint is configured with a minimal ruleset (see `.eslintrc.json`). Run:
```
npm run lint
```
Auto-fix (where safe):
```
npm run lint:fix
```

### Tests
Lightweight, dependency-free tests exercise core logic (state mutations, undo, import normalization, date validation).
Run:
```
npm test
```
All tests are simple Node scripts under `test/` – no DOM required.

## License
MIT
