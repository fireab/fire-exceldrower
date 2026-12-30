// Home screen: create a new drawing, or open a recent / older one.
import React, { useEffect, useRef, useState } from 'react';
import { exportToSvg, restore } from '@excalidraw/excalidraw';
import logo from '../build/icon.svg';

const WEEK = 7 * 24 * 60 * 60 * 1000;

export default function Home({ onOpen, onNew, onRenamed, onTrashed }) {
  const [drawings, setDrawings] = useState(null);
  const [dir, setDir] = useState('');

  const refresh = () => window.fire.list().then(setDrawings);
  useEffect(() => {
    refresh();
    window.fire.dir().then(setDir);
  }, []);

  const openFile = async () => {
    const file = await window.fire.pickFile();
    if (file) onOpen(file);
  };

  // Open tabs must follow when their drawing is renamed or trashed here.
  const renamed = (from, to) => { onRenamed(from, to); refresh(); };
  const trashed = (file) => { onTrashed(file); refresh(); };

  const now = Date.now();
  const recent = (drawings || []).filter((d) => now - d.modified < WEEK);
  const older = (drawings || []).filter((d) => now - d.modified >= WEEK);

  return (
    <div className="home">
      <header>
        <h1><img src={logo} alt="" className="logo" />fire-exceldrower</h1>
        <div className="actions">
          <button className="primary" onClick={onNew}>+ New drawing</button>
          <button onClick={openFile}>Open file…</button>
        </div>
      </header>
      <p className="folder">Saved in <code>{dir}</code></p>

      {drawings && drawings.length === 0 && (
        <div className="empty">No drawings yet. Click <b>New drawing</b> to start.</div>
      )}
      <Section title="Recent" items={recent} onOpen={onOpen} onRenamed={renamed} onTrashed={trashed} />
      <Section title="Older" items={older} onOpen={onOpen} onRenamed={renamed} onTrashed={trashed} />
    </div>
  );
}

function Section({ title, items, ...actions }) {
  if (!items.length) return null;
  return (
    <section>
      <h2>{title}</h2>
      <div className="grid">
        {items.map((d) => <Card key={d.path} drawing={d} {...actions} />)}
      </div>
    </section>
  );
}

function Card({ drawing, onOpen, onRenamed, onTrashed }) {
  const [renaming, setRenaming] = useState(false);

  const rename = async (value) => {
    setRenaming(false);
    if (value.trim() && value.trim() !== drawing.name) {
      onRenamed(drawing.path, await window.fire.rename(drawing.path, value.trim()));
    }
  };
  const trash = async () => {
    if (confirm(`Move "${drawing.name}" to the trash?`)) {
      await window.fire.trash(drawing.path);
      onTrashed(drawing.path);
    }
  };

  return (
    <div className="card">
      <div className="thumb" onClick={() => onOpen(drawing.path)}>
        <Thumbnail file={drawing.path} version={drawing.modified} />
      </div>
      <div className="meta">
        {renaming ? (
          <input autoFocus defaultValue={drawing.name}
            onBlur={(e) => rename(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') e.target.blur();
              if (e.key === 'Escape') setRenaming(false);
            }} />
        ) : (
          <span className="name" title={drawing.name} onDoubleClick={() => setRenaming(true)}>
            {drawing.name}
          </span>
        )}
        <span className="time">{timeAgo(drawing.modified)}</span>
        <div className="card-actions">
          <button title="Rename" onClick={() => setRenaming(true)}>✎</button>
          <button title="Move to trash" onClick={trash}>🗑</button>
        </div>
      </div>
    </div>
  );
}

// Small SVG preview of a drawing, made with Excalidraw's own exporter.
function Thumbnail({ file, version }) {
  const box = useRef(null);
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const data = restore(JSON.parse(await window.fire.read(file)), null, null);
        const elements = data.elements.filter((e) => !e.isDeleted);
        if (!elements.length || cancelled) return;
        const svg = await exportToSvg({
          elements,
          files: data.files,
          appState: { ...data.appState, exportBackground: false },
          exportPadding: 10,
        });
        if (!cancelled && box.current) box.current.replaceChildren(svg);
      } catch {
        // Unreadable file: just show an empty preview.
      }
    })();
    return () => { cancelled = true; };
  }, [file, version]);
  return <div className="thumb-inner" ref={box} />;
}

function timeAgo(ms) {
  const s = Math.round((Date.now() - ms) / 1000);
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
  if (s < 7 * 86400) return `${Math.floor(s / 86400)} d ago`;
  return new Date(ms).toLocaleDateString();
}
