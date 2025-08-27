# Beast TODO

_Editors note: This whole repository is created simply for testing agent coding in VS Code, using Burke Holland's [Beast Mode](https://gist.github.com/burkeholland/88af0249c4b6aff3820bf37898c8bacf#file-beastmode-install-md) ([v3.1](https://gist.githubusercontent.com/burkeholland/88af0249c4b6aff3820bf37898c8bacf/raw/f2bf4380b2dd886f1344544f8125c5ea10854a9c/beastmode3.1.chatmode.md) at the time of writing). This single paragraph is the only thing I've written myself in this repository. The chat leading up to this can be seen in CHAT.md (updated per commit 6ee950c)._

Modern, accessible, offline‑first TODO list implemented with vanilla HTML/CSS + TypeScript (Vite build pipeline, no frameworks).

## Why you saw a MIME type error

If you served the root directory with a static server (e.g. `npx http-server -p 8000`) you loaded `index.html` which references:

```html
<script type="module" src="/src/main.ts"></script>
```

Browsers do **not** transpile or execute raw TypeScript. Most static servers also send `.ts` with an unknown or incorrect MIME (some OS configs map `.ts` to `video/mp2t`). Hence the error:

> Expected a JavaScript-or-Wasm module script but the server responded with a MIME type of "video/mp2t".

Use the Vite dev server (it transforms `/src/main.ts` to JS on the fly), or build and serve the `dist/` output. See below.

## Quick Start (Development)

```bash
npm install
npm run dev
```

Open the printed local URL (default: http://localhost:5173/). Vite handles TypeScript, module resolution, and HMR.

## Production Build & Static Serve

```bash
npm run build         # Produces dist/
npx http-server -p 8000 dist
# or any static host: serve the dist/ folder ONLY
```

The built `dist/index.html` references hashed JS assets (no raw `.ts` files).

## (Optional) Direct file:// Usage

Not recommended now that we rely on TypeScript. If you need a pure JS fallback, you could introduce a compiled bundle or add a separate non‑TS entry—currently not provided.

## Features

- Add tasks (title required, optional description)
- Edit tasks inline
- Mark complete / incomplete
- Delete tasks (with confirmation)
- Filter: All / Active / Done
- Reorder via drag & drop or keyboard (All view only) using Move buttons or arrow keys on the handle
- Bulk clear completed
- Export / Import tasks (JSON)
- Persistent using IndexedDB (localForage) + localStorage mirror
- Undo for add, edit, delete, reorder (order snapshot), clear-completed, import, and due-date sort (button or Ctrl/Cmd+Z)
- Theme toggle (light/dark) with persistence + system default fallback
- Accessible: semantic HTML, ARIA labels, improved announcements, keyboard navigation, optional grouping of completed tasks
- Responsive + supports light/dark mode via `prefers-color-scheme`
- Adaptive pagination based on viewport height
- Due date support + sort by due

## Running Tests

Unit & DOM tests (Vitest):

```bash
npm test         # headless
npm run test:ui  # interactive UI
```

E2E scaffold (Playwright) present; add specs then:

```bash
npm run e2e
```

## Keyboard Tips

- Focus drag handle then Arrow Up / Arrow Down to reorder
- Enter on Edit button to switch to edit mode
- Esc (browser default) or Cancel button to abort editing
- Press Enter in description (without Shift) to quickly add task
- Ctrl+Z / Cmd+Z to undo last change

## Data Storage

Primary: IndexedDB via localforage (store name `todos`). Mirrored to `localStorage` key `beast_todos_v1` as a lightweight backup.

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
- Automated a11y regression tests run with axe-core via Playwright (`npm run e2e:a11y`) scanning for critical & serious issues (color contrast rule intentionally disabled for now).

## Browser Support

Modern evergreen browsers. UUID polyfill provided if `crypto.randomUUID` unavailable.

## Development Scripts

```bash
npm run dev        # Vite dev server
npm run build      # Production build (outputs dist/)
npm run preview    # Serve built dist/ locally via Vite
npm run lint       # ESLint
npm run lint:fix   # ESLint with --fix
npm run format     # Prettier write
npm test           # Vitest run
npm run test:ui    # Vitest UI
npm run e2e        # Playwright tests (add specs first)
```

## Development

### Notes

- Legacy non-module fallback removed after TS migration; rely on build step now.
- For a purely static host, always deploy the `dist/` folder produced by `npm run build`.

## License

MIT
