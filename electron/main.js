// Electron main process: opens the window and does all file work for the UI.
// The UI (src/) talks to this file only through the functions in preload.cjs.

import { app, BrowserWindow, dialog, ipcMain, Menu, net, protocol, shell } from 'electron';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import * as storage from '../shared/storage.js';

const here = path.dirname(fileURLToPath(import.meta.url));
let win;

// --- watching the open drawing --------------------------------------------
// When an AI agent (via the MCP server) changes the open file, we tell the UI
// to reload it. `lastWritten` lets us ignore changes we made ourselves.
let watcher = null;
let watchedFile = null;
let lastWritten = null;

function watchFile(file) {
  watcher?.close();
  watcher = null;
  watchedFile = file;
  lastWritten = null;
  if (!file) return;
  // Watch the folder (not the file): saves replace the file via rename.
  let timer;
  watcher = fs.watch(path.dirname(file), (_event, changed) => {
    if (changed !== path.basename(file)) return;
    clearTimeout(timer);
    timer = setTimeout(() => {
      if (watchedFile !== file || !fs.existsSync(file)) return;
      const text = fs.readFileSync(file, 'utf8');
      if (text === lastWritten) return;
      lastWritten = text;
      win?.webContents.send('file-changed', text);
    }, 150);
  });
}

// --- functions the UI can call --------------------------------------------
const api = {
  dir: () => storage.drawingsDir(),
  list: () => storage.listDrawings(),
  create: () => storage.createDrawing('Untitled').path,
  read: (file) => fs.readFileSync(file, 'utf8'),
  open(file) {
    watchFile(file);
    return fs.readFileSync(file, 'utf8');
  },
  save(file, text) {
    lastWritten = text;
    storage.writeText(file, text);
  },
  rename(file, name) {
    const target = storage.renameDrawing(file, name);
    if (watchedFile === file) watchFile(target);
    return target;
  },
  trash(file) {
    if (watchedFile === file) watchFile(null);
    storage.trashDrawing(file);
  },
  close: () => watchFile(null),
  async pickFile() {
    const res = await dialog.showOpenDialog(win, {
      properties: ['openFile'],
      filters: [{ name: 'Excalidraw drawing', extensions: ['excalidraw', 'json'] }],
    });
    return res.canceled ? null : res.filePaths[0];
  },
};

for (const [name, fn] of Object.entries(api)) {
  ipcMain.handle(name, (_e, ...args) => fn(...args));
}
// Blocking save, used only when the window is closing.
ipcMain.on('saveSync', (e, file, text) => {
  api.save(file, text);
  e.returnValue = true;
});

// --- window ---------------------------------------------------------------
function createWindow() {
  win = new BrowserWindow({
    width: 1280,
    height: 820,
    title: 'fire-exceldrower',
    icon: path.join(here, 'icon.png'),
    webPreferences: { preload: path.join(here, 'preload.cjs') },
  });
  // Open links from drawings in the normal browser, not inside the app.
  win.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url);
    return { action: 'deny' };
  });
  win.loadURL(process.env.VITE_DEV_URL || 'app://ui/index.html');
}

// The built UI (dist/) is served as app://ui/... instead of file://, because
// file:// pages cannot fetch() local files (Excalidraw needs that for fonts).
const distDir = path.join(here, '..', 'dist');
protocol.registerSchemesAsPrivileged([
  { scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true } },
]);
function serveUi() {
  protocol.handle('app', (req) => {
    const file = path.join(distDir, decodeURIComponent(new URL(req.url).pathname));
    if (!file.startsWith(distDir)) return new Response('Not found', { status: 404 });
    return net.fetch(pathToFileURL(file).href);
  });
}

Menu.setApplicationMenu(null);
app.whenReady().then(() => {
  serveUi();
  createWindow();
});
app.on('window-all-closed', () => app.quit());
