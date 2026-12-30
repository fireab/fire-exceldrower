import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import '@excalidraw/excalidraw/index.css';
import './styles.css';
import Home from './Home.jsx';
import Editor from './Editor.jsx';
import TabBar from './TabBar.jsx';

// Load Excalidraw fonts from the app folder (see vite.config.js), not a CDN.
window.EXCALIDRAW_ASSET_PATH = new URL('./', location.href).href;

// A tab is { id, file, loaded }. Its editor is created the first time the tab
// is shown (`loaded`) and then stays alive, hidden, until the tab is closed.
// That keeps undo history, zoom and position when switching tabs.
let nextId = 1;
const newTab = (file, loaded) => ({ id: nextId++, file, loaded });

// Open tabs are remembered between runs. `active` is a tab id, or null for Home.
function restoreTabs() {
  try {
    const { files, active } = JSON.parse(localStorage.getItem('tabs'));
    const tabs = files.map((file, i) => newTab(file, i === active));
    return { tabs, active: tabs[active]?.id ?? null };
  } catch {
    return { tabs: [], active: null };
  }
}

const show = ({ tabs }, id) => ({
  tabs: tabs.map((t) => (t.id === id ? { ...t, loaded: true } : t)),
  active: id,
});

function App() {
  const [state, setState] = useState(restoreTabs);
  const { tabs, active } = state;

  useEffect(() => {
    localStorage.setItem('tabs', JSON.stringify({
      files: tabs.map((t) => t.file),
      active: tabs.findIndex((t) => t.id === active),
    }));
  }, [state]);

  // Leaving a text box makes Excalidraw keep the text being typed.
  const finishTyping = () => document.activeElement?.blur();

  const select = (id) => {
    finishTyping();
    setState((s) => show(s, id));
  };

  const open = (file) => setState((s) => {
    const existing = s.tabs.find((t) => t.file === file);
    if (existing) return show(s, existing.id);
    const tab = newTab(file, true);
    return { tabs: [...s.tabs, tab], active: tab.id };
  });

  const createNew = async () => {
    finishTyping();
    open(await window.fire.create());
  };

  const close = async (id) => {
    finishTyping();
    await new Promise((done) => setTimeout(done, 50)); // let the typed text reach the editor
    setState((s) => {
      const i = s.tabs.findIndex((t) => t.id === id);
      if (i < 0) return s;
      const rest = s.tabs.filter((t) => t.id !== id);
      if (s.active !== id) return { ...s, tabs: rest };
      return show({ tabs: rest }, (rest[i] ?? rest[i - 1])?.id ?? null);
    });
  };

  const renamed = (from, to) => setState((s) => ({
    ...s,
    tabs: s.tabs.map((t) => (t.file === from ? { ...t, file: to } : t)),
  }));

  const trashed = (file) => setState((s) => ({ ...s, tabs: s.tabs.filter((t) => t.file !== file) }));

  // Ctrl+Tab / Ctrl+Shift+Tab: next / previous tab (Home included). Ctrl+W: close.
  const onKey = useRef(null);
  onKey.current = (e) => {
    if (!e.ctrlKey || e.altKey) return;
    const switching = e.key === 'Tab';
    const closing = e.key.toLowerCase() === 'w' && !e.shiftKey;
    if (!switching && !closing) return;
    e.preventDefault();
    e.stopPropagation();
    if (document.querySelector('.excalidraw-modal-container .Modal')) return; // a dialog is open
    if (closing) {
      if (active !== null && !e.repeat) close(active);
      return;
    }
    const ids = [null, ...tabs.map((t) => t.id)];
    const step = e.shiftKey ? -1 : 1;
    select(ids[(ids.indexOf(active) + step + ids.length) % ids.length]);
  };
  useEffect(() => {
    const listener = (e) => onKey.current(e);
    window.addEventListener('keydown', listener, true);
    return () => window.removeEventListener('keydown', listener, true);
  }, []);

  // Editors come before Home, so a tab saves before Home lists the drawings.
  return (
    <>
      <TabBar tabs={tabs} active={active} onSelect={select} onClose={close} onNew={createNew} />
      <main>
        {tabs.filter((t) => t.loaded).map((t) => (
          <div key={t.id} className={t.id === active ? 'screen' : 'screen hidden'}>
            <Editor file={t.file} active={t.id === active} onRenamed={renamed} />
          </div>
        ))}
        {active === null && (
          <div className="screen">
            <Home onOpen={open} onNew={createNew} onRenamed={renamed} onTrashed={trashed} />
          </div>
        )}
      </main>
    </>
  );
}

createRoot(document.getElementById('root')).render(<App />);
