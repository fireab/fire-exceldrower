// Bridge between the UI and electron/main.js. Exposes `window.fire`.
// Every function here matches one entry in the `api` object in main.js.
const { contextBridge, ipcRenderer } = require('electron');

const call = (name) => (...args) => ipcRenderer.invoke(name, ...args);

contextBridge.exposeInMainWorld('fire', {
  dir: call('dir'),
  list: call('list'),
  create: call('create'),
  read: call('read'),
  open: call('open'),
  save: call('save'),
  saveSync: (file, text) => ipcRenderer.sendSync('saveSync', file, text),
  rename: call('rename'),
  trash: call('trash'),
  close: call('close'),
  pickFile: call('pickFile'),
  // Called with the new file text when an agent edits the open drawing.
  onFileChanged(callback) {
    const listener = (_e, text) => callback(text);
    ipcRenderer.on('file-changed', listener);
    return () => ipcRenderer.removeListener('file-changed', listener);
  },
});
