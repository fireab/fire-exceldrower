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
move to trash, and edit the open file with the MCP server to see it reload.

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

## CI and releases (GitHub Actions)

`.github/workflows/release.yml` runs on every push to `master`/`main`, on pull
requests, and on version tags. On both Ubuntu and Windows it runs `npm ci`,
`npm test`, builds the packages, and runs `npm run smoke` against the packaged
app (it starts `<app> --mcp` and creates a drawing through MCP). The packages
are kept as workflow artifacts, so you can download a build of any commit from
the run's page.

When the push is a tag like `v0.2.0`, a last job creates the GitHub release and
attaches the `.exe`, `.deb` and `.AppImage`. The tag must match `version` in
`package.json`, or the build fails.

## Releasing

1. Bump `version` in `package.json` (and in `mcp/server.js`), then run
   `npm install` so `package-lock.json` matches.
2. Run `npm test` and try the app.
3. Commit (`Release vX.Y.Z`), tag and push:

   ```bash
   git tag vX.Y.Z
   ```

   ```bash
   git push && git push --tags
   ```

4. Wait for the *Build and release* workflow to finish. The release appears on
   the repo's Releases page with release notes made from the commits. Edit the
   notes there if you like.

If the workflow fails, fix the problem, delete the tag
(`git tag -d vX.Y.Z && git push --delete origin vX.Y.Z`) and tag again.

Users follow [USER_GUIDE.md](USER_GUIDE.md), so update it when install steps
or file names change.
