# Development guide

## Rules

These also live in [`CLAUDE.md`](../CLAUDE.md) so AI assistants follow them.

1. Commit every change as you make it: one commit per feature or fix, with a clear message.
2. No AI co-author lines (`Co-Authored-By: Claude` or similar) in commits or PRs.
3. Keep it simple, fast and easy to maintain: plain JavaScript, few dependencies.
4. Update `README.md` / `docs/` in the same commit as the change they describe.

## Setup

Node.js 20+ and npm, on Linux or Windows. (Building the Windows installer on Linux also needs Wine.)

```bash
npm install
```

```bash
npm run dev
```

`npm run dev` starts Vite (UI hot reload) and Electron. Changes in `src/` show
up at once; changes in `electron/` need a restart (close the window, run again).

To keep test drawings away from your real ones:

```bash
FIRE_EXCELDROWER_DIR=/tmp/fire-test npm run dev
```

## Testing

```bash
npm test
```

This starts the MCP server and drives it with a real MCP client
(`test/mcp.test.js`). Add a test for every new MCP tool.

The desktop UI has no automated tests yet. Before committing a UI change, check
by hand: create a drawing, draw, go Home (preview shows it), reopen, rename,
move to trash, and edit the open file with the MCP server to see it reload. With
two tabs open, also check that undo and zoom survive switching, and that tabs
come back after a restart.

## Common tasks

**Add something the UI can ask the main process to do** (e.g. "duplicate drawing"):
1. Add a function to the `api` object in `electron/main.js` (file helpers go in `shared/storage.js`).
2. Add the same name to `electron/preload.cjs`.
3. Call `window.fire.yourFunction()` from `src/`.

**Add an MCP tool:** see [MCP.md › Adding a tool](MCP.md#adding-a-tool).

**Change how drawings are zoomed when opened:** `FIT` in `src/Editor.jsx`.

**Change the save delay:** `SAVE_DELAY_MS` in `src/Editor.jsx`.

**Change what "recent" means:** `WEEK` in `src/Home.jsx`.

## Updating dependencies

```bash
npm outdated
```

```bash
npm update
```

After updating `@excalidraw/excalidraw`, delete `src/public/fonts` so the new
fonts are copied, then run the app and `npm test`.

## Packaging notes

- Only `dependencies` in `package.json` are shipped inside the app. The UI
  libraries (React, Excalidraw) are `devDependencies` because Vite already
  bundles them into `dist/`. Keep it that way: it saves ~70 MB.
- `homepage` in `package.json` is the GitHub repo (the `.deb` format requires
  one).
- Windows uses an NSIS installer: one click, per user, no admin rights
  (`build.nsis` in `package.json`). It isn't code-signed, so Windows
  SmartScreen warns on first run; signing needs a paid certificate.
- Deleting a drawing uses Electron's `shell.trashItem`, which uses the Trash
  on Linux and the Recycle Bin on Windows.
- The icon's source is `build/icon.svg`. After editing it, run `npm run icons`
  to render `build/icons/<size>x<size>.png` (16–512 px, used by the `.deb` and
  AppImage), `build/icon.png` and `electron/icon.png` (window icon). Commit the
  PNGs too. The home screen shows the SVG directly.

## README screenshots

`docs/images/home.png` and `docs/images/editor.png` are shown in the README.
Retake them when the UI changes visibly: use a folder of tidy demo drawings
(`FIRE_EXCELDROWER_DIR=/some/demo/folder npm start`), make the window about
1280×820, and save screenshots at 2× scale so they stay sharp. Don't show real
personal drawings or paths.

## CI and releases (GitHub Actions)

`.github/workflows/release.yml` runs on every push to `master`/`main`, on pull
requests, and from the **Run workflow** button on the Actions tab. On both
Ubuntu and Windows it runs `npm ci`, `npm test`, builds the packages, and runs
`npm run smoke` against the packaged app (it starts `<app> --mcp` and creates a
drawing through MCP). The packages are kept as workflow artifacts, so you can
download a build of any commit from the run's page.

After both builds pass on `master`/`main`, the `release` job reads `version`
from `package.json`. If there is no GitHub release `v<version>` yet, it creates
one, with its tag on that commit, release notes made from the commits, and the
`.exe`, `.deb` and `.AppImage` attached. If that version is already released,
it does nothing. You never tag by hand.

## Releasing

1. Bump `version` in `package.json` (and in `mcp/server.js`), then run
   `npm install` so `package-lock.json` matches.
2. Run `npm test` and try the app.
3. Commit (`Release vX.Y.Z`) and push:

   ```bash
   git push
   ```

4. Wait for the *Build and release* workflow to finish. The release appears on
   the repo's Releases page. Edit the notes there if you like.

If the workflow fails, fix the problem and push again: the release is only made
once a run passes.

Users follow [USER_GUIDE.md](USER_GUIDE.md), so update it when install steps
or file names change.
