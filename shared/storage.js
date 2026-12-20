// Drawing files on disk. Used by both the desktop app (electron/main.js)
// and the MCP server (mcp/server.js), so both always see the same files.
//
// A drawing is a plain `.excalidraw` JSON file in the drawings folder.
// Its "name" is the file name without the extension.

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

export const EXT = '.excalidraw';

// Folder can be changed with the FIRE_EXCELDROWER_DIR environment variable.
export function drawingsDir() {
  const dir = process.env.FIRE_EXCELDROWER_DIR
    || path.join(os.homedir(), 'Documents', 'fire-exceldrower');
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

// Turn a user/agent supplied name into a safe file name (no folders, no dots tricks).
export function safeName(name) {
  const clean = String(name ?? '')
    .replace(/\.excalidraw$/i, '')
    .replace(/[\/\\:*?"<>|\x00-\x1f]/g, '-')
    .replace(/^\.+/, '')
    .trim();
  return clean || 'Untitled';
}

export function pathFor(name) {
  return path.join(drawingsDir(), safeName(name) + EXT);
}

export function emptyScene() {
  return {
    type: 'excalidraw',
    version: 2,
    source: 'fire-exceldrower',
    elements: [],
    appState: { viewBackgroundColor: '#ffffff' },
    files: {},
  };
}

// All drawings in the folder, newest first.
export function listDrawings() {
  const dir = drawingsDir();
  return fs.readdirSync(dir)
    .filter((f) => f.endsWith(EXT))
    .map((f) => {
      const file = path.join(dir, f);
      const stat = fs.statSync(file);
      return { name: f.slice(0, -EXT.length), path: file, modified: stat.mtimeMs };
    })
    .sort((a, b) => b.modified - a.modified);
}

// Pick a name that is not taken yet: "Untitled", "Untitled 2", ...
export function uniqueName(base = 'Untitled') {
  const name = safeName(base);
  if (!fs.existsSync(pathFor(name))) return name;
  for (let i = 2; ; i++) {
    if (!fs.existsSync(pathFor(`${name} ${i}`))) return `${name} ${i}`;
  }
}

export function createDrawing(name) {
  const finalName = uniqueName(name);
  writeScene(pathFor(finalName), emptyScene());
  return { name: finalName, path: pathFor(finalName) };
}

export function readScene(file) {
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}

// Write via a temp file + rename so a reader never sees a half-written file.
export function writeText(file, text) {
  const tmp = `${file}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, text);
  fs.renameSync(tmp, file);
}

export function writeScene(file, scene) {
  writeText(file, JSON.stringify(scene, null, 2));
}

export function renameDrawing(file, newName) {
  const target = pathFor(uniqueName(newName));
  fs.renameSync(file, target);
  return target;
}

// Moves the file to the system trash folder instead of deleting it for good.
export function trashDrawing(file) {
  const trash = path.join(os.homedir(), '.local', 'share', 'Trash');
  const filesDir = path.join(trash, 'files');
  const infoDir = path.join(trash, 'info');
  fs.mkdirSync(filesDir, { recursive: true });
  fs.mkdirSync(infoDir, { recursive: true });
  let base = path.basename(file);
  while (fs.existsSync(path.join(filesDir, base))) base = `${Date.now()}-${base}`;
  fs.writeFileSync(
    path.join(infoDir, base + '.trashinfo'),
    `[Trash Info]\nPath=${encodeURI(file)}\nDeletionDate=${new Date().toISOString().slice(0, 19)}\n`,
  );
  fs.renameSync(file, path.join(filesDir, base));
}
