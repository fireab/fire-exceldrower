# Architecture

fire-exceldrower has three parts. They never talk to each other directly:
they share **files on disk**.

```
 ┌──────────── Desktop app (Electron) ────────────┐
 │  src/  (UI, React + Excalidraw)                │
 │     │  window.fire.*  (preload.cjs)            │
 │     ▼                                          │
 │  electron/main.js  ── reads/writes/watches ──┐ │
 └──────────────────────────────────────────────┼─┘
                                                ▼
                         ~/Documents/fire-exceldrower/*.excalidraw
                                                ▲
 ┌──────────── MCP server (Node) ───────────────┼─┐
 │  mcp/server.js  ──── reads/writes ───────────┘ │
 │     ▲ stdio                                     │
 └─────┼───────────────────────────────────────────┘
       AI agent (Claude Code, Cursor, …)

 shared/storage.js   file helpers used by main.js and server.js
 shared/elements.js  builds Excalidraw elements (used by server.js)
```

## Folders

| Path | What is in it |
| --- | --- |
| `electron/main.js` | Electron main process. Opens the window (or, with `--mcp`, runs the MCP server), serves the built UI as `app://ui/…`, does all file work, watches the open files. |
| `electron/preload.cjs` | The only bridge from UI to main process. Exposes `window.fire.*`. |
| `src/main.jsx` | UI entry. Holds the open tabs, shows Home or an editor, handles tab shortcuts. |
| `src/TabBar.jsx` | The row of tabs: Home, open drawings, new drawing. |
| `src/nameOf.js` | File path → drawing name. |
| `src/Home.jsx` | Home screen: new / open / recent / older drawings, rename, trash, previews. |
| `src/Editor.jsx` | One open drawing: Excalidraw canvas, autosave, live reload, rename. |
| `src/styles.css` | All app styles (Excalidraw brings its own). |
| `shared/storage.js` | Drawings folder, list/create/read/write/rename. |
| `shared/elements.js` | Create shapes, text, labels and bound arrows; summarize a drawing. |
| `mcp/server.js` | MCP server: one `registerTool` call per tool. |
| `scripts/dev.js` | `npm run dev`: Vite dev server + Electron. |
| `scripts/smoke-mcp.js` | `npm run smoke`: checks a packaged app works as an MCP server (used by CI). |
| `.github/workflows/release.yml` | CI: test and package on Linux and Windows; publish a release when `package.json` has a new version. |
| `scripts/make-icons.js` | `npm run icons`: renders `build/icon.svg` to PNGs. |
| `build/` | App icon: `icon.svg` (source) and rendered PNGs in `icons/`. |
| `test/` | Tests (`npm test`). |
| `docs/images/` | Screenshots used in the README. |
| `dist/` | Built UI (generated, not committed). |
| `src/public/fonts/` | Excalidraw fonts copied by `vite.config.js` (generated, not committed). |

## How things flow

**Opening a drawing.** `Home` calls `window.fire.open(path)` → `main.js` reads
the file and starts watching it → `Editor` passes the JSON through Excalidraw's
`restore()` and shows it, then zooms so the whole drawing fits the window
(never above 100%, so small drawings are not blown up).

**Tabs.** `App` in `main.jsx` keeps a list of tabs. A tab's `Editor` is created
the first time the tab is shown and then stays alive until the tab is closed;
inactive ones are hidden with CSS (`.screen.hidden`), not removed. That is what
keeps undo history and zoom, at the cost of memory per opened tab. The list is
saved in `localStorage`, so tabs come back after a restart, and only the active
one is loaded at start.

**Saving.** Excalidraw calls `onChange` on every change. `Editor` serializes the
scene with `serializeAsJSON`, and if it differs from the last saved text, saves
it 500 ms later (`SAVE_DELAY_MS`). When you switch or close a tab it saves at once;
when the window closes it saves with a blocking call (`saveSync`).
Opening a drawing, or reloading it after an outside change, never writes the
file: only real edits do. Files are written to a temp file and renamed, so nobody reads half a file.

**Live updates from agents.** The MCP server just rewrites the file. `main.js`
watches the folder of every loaded tab's drawing; when such a file changes and
the content is not what the app itself last wrote, it sends `file-changed` to
the UI, and that drawing's `Editor` calls `updateScene`, even in a hidden tab. If you and an agent edit at the very same moment, the last
write wins.

**MCP mode.** `fire-exceldrower --mcp` opens no window: `main.js` starts its
own binary again with `ELECTRON_RUN_AS_NODE=1` to run `mcp/server.js` as plain
Node, passing stdin/stdout straight through. So installed users get the MCP
server without installing Node.js or knowing where the app's files are.

**Recent vs older.** There is no separate "recent files" database: the home
screen lists the drawings folder sorted by file modification time. "Recent" is
the last 7 days. Files opened with *Open file…* are edited in place and are not
copied into the folder.

## Why these choices

- **Plain `.excalidraw` files** — nothing to migrate, easy to back up or sync
  (git, Syncthing, Dropbox), and they open in excalidraw.com.
- **Files instead of a socket between app and MCP** — the MCP server works with
  or without the app running, and there is no protocol to keep in sync.
- **`app://` instead of `file://`** — Excalidraw `fetch()`es its fonts, which
  `file://` pages are not allowed to do.
- **Plain JavaScript, few dependencies** — easy to maintain. The only runtime
  dependencies are React, Excalidraw, the MCP SDK and zod.

## Known limits

- The Content Security Policy blocks all network access. Excalidraw lists a CDN
  as a fallback for fonts, so you may see harmless "violates the following
  Content Security Policy" messages in the dev console; the local fonts load.
- Text sizes made by the MCP server are estimates. Excalidraw re-measures them
  when the text is edited.
