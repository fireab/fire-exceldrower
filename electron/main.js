// Electron main process: opens the window and does all file work for the UI.
// The UI (src/) talks to this file only through the functions in preload.cjs.

import { app, BrowserWindow, dialog, ipcMain, Menu, net, protocol, shell } from 'electron';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import * as storage from '../shared/storage.js';

const here = path.dirname(fileURLToPath(import.meta.url));
let win;

// --- watching the open drawings -------------------------------------------
// When an AI agent (via the MCP server) changes an open file, we tell the UI
// to reload it. There is one entry per open tab: file -> { watcher, lastWritten }.
// `lastWritten` lets us ignore changes we made ourselves.
const open = new Map();

function watchFile(file) {
  unwatchFile(file);
  // Watch the folder (not the file): saves replace the file via rename.
  let timer;
  const entry = { lastWritten: null };
  entry.watcher = fs.watch(path.dirname(file), (_event, changed) => {
    if (changed !== path.basename(file)) return;
    clearTimeout(timer);
    timer = setTimeout(() => {
      if (open.get(file) !== entry || !fs.existsSync(file)) return;
      const text = fs.readFileSync(file, 'utf8');
      if (text === entry.lastWritten) return;
      entry.lastWritten = text;
      win?.webContents.send('file-changed', file, text);
    }, 150);
  });
  open.set(file, entry);
}

function unwatchFile(file) {
  open.get(file)?.watcher.close();
  open.delete(file);
}

// --- functions the UI can call --------------------------------------------
const api = {
  dir: () => storage.drawingsDir(),
  list: () => storage.listDrawings(),
  create: () => storage.createDrawing('Untitled').path,
  read: (file) => fs.readFileSync(file, 'utf8'),
  open(file) {
    const text = fs.readFileSync(file, 'utf8');
    watchFile(file);
    return text;
  },
  save(file, text) {
    if (open.has(file)) open.get(file).lastWritten = text;
    storage.writeText(file, text);
  },
  rename(file, name) {
    const target = storage.renameDrawing(file, name);
    if (open.has(file)) {
      unwatchFile(file);
      watchFile(target);
    }
    return target;
  },
  // Moves the file to the system trash: Trash on Linux, Recycle Bin on Windows.
  async trash(file) {
    await shell.trashItem(file);
    unwatchFile(file);
  },
  close: (file) => unwatchFile(file),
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

// --- MCP mode ---------------------------------------------------------------
// `fire-exceldrower --mcp` runs the MCP server (mcp/server.js) on stdio instead
// of opening a window, so installed users need no Node.js or file paths.
// The app's own binary runs the server as plain Node (ELECTRON_RUN_AS_NODE).
// Without a screen (SSH, servers, CI) Linux also needs --ozone-platform=headless
// on the command line: Chromium checks for a display before this file runs.
function runMcpServer() {
  app.disableHardwareAcceleration(); // no window, so no GPU process needed
  const server = path.join(here, '..', 'mcp', 'server.js');
  const child = spawn(process.execPath, [server], {
    stdio: 'inherit',
    env: { ...process.env, ELECTRON_RUN_AS_NODE: '1' },
  });
  child.on('exit', (code) => app.exit(code ?? 0));
}

if (process.argv.includes('--mcp')) {
  runMcpServer();
} else {
  Menu.setApplicationMenu(null);
  app.whenReady().then(() => {
    serveUi();
    createWindow();
  });
  app.on('window-all-closed', () => app.quit());
}
