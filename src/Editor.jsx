// Editor screen: one drawing, saved automatically to its file.
import React, { useEffect, useRef, useState } from 'react';
import { Excalidraw, restore, serializeAsJSON } from '@excalidraw/excalidraw';

const SAVE_DELAY_MS = 500;
// On open, zoom so the whole drawing fits: content fills 90% of the window,
// but small drawings are never enlarged past 100%.
const FIT = { fitToViewport: true, viewportZoomFactor: 0.9, maxZoom: 1 };

const nameOf = (file) => file.split('/').pop().replace(/\.(excalidraw|json)$/i, '');

export default function Editor({ file, onClose, onRenamed }) {
  const [initialData, setInitialData] = useState(null);
  const [status, setStatus] = useState('Saved');
  const apiRef = useRef(null);
  const [api, setApi] = useState(null);
  const fileRef = useRef(file);
  const pending = useRef(null); // text waiting to be saved
  const lastSaved = useRef(null);
  const timer = useRef(null);

  // Load the file once.
  useEffect(() => {
    window.fire.open(file).then((text) => {
      lastSaved.current = text;
      const data = restore(JSON.parse(text), null, null);
      setInitialData(data);
    });
  }, [file]);

  // Fit the drawing to the window once the canvas is ready.
  useEffect(() => {
    if (!api) return;
    const frame = requestAnimationFrame(() => {
      if (api.getSceneElements().length) api.scrollToContent(api.getSceneElements(), FIT);
    });
    return () => cancelAnimationFrame(frame);
  }, [api]);

  const flush = () => {
    clearTimeout(timer.current);
    if (pending.current === null) return;
    const text = pending.current;
    pending.current = null;
    lastSaved.current = text;
    window.fire.save(fileRef.current, text).then(() => setStatus('Saved'));
  };

  // Save before the window closes.
  useEffect(() => {
    const onUnload = () => {
      if (pending.current !== null) window.fire.saveSync(fileRef.current, pending.current);
    };
    window.addEventListener('beforeunload', onUnload);
    return () => window.removeEventListener('beforeunload', onUnload);
  }, []);

  // Reload when someone else (e.g. an AI agent via MCP) changes the file.
  useEffect(() => window.fire.onFileChanged((text) => {
    const api = apiRef.current;
    if (!api) return;
    const data = restore(JSON.parse(text), null, null);
    lastSaved.current = text;
    pending.current = null;
    api.updateScene({ elements: data.elements });
    if (data.files) api.addFiles(Object.values(data.files));
  }), []);

  const onChange = (elements, appState, files) => {
    const text = serializeAsJSON(elements, appState, files, 'local');
    if (text === lastSaved.current) return;
    pending.current = text;
    setStatus('Saving…');
    clearTimeout(timer.current);
    timer.current = setTimeout(flush, SAVE_DELAY_MS);
  };

  const goHome = async () => {
    flush();
    await window.fire.close();
    onClose();
  };

  const rename = async (value) => {
    const name = value.trim();
    if (!name || name === nameOf(fileRef.current)) return;
    flush();
    fileRef.current = await window.fire.rename(fileRef.current, name);
    onRenamed(fileRef.current);
  };

  if (!initialData) return <div className="loading">Loading…</div>;

  return (
    <div className="editor">
      <Excalidraw
        initialData={initialData}
        excalidrawAPI={(a) => { apiRef.current = a; setApi(a); }}
        onChange={onChange}
        name={nameOf(file)}
        UIOptions={{ canvasActions: { loadScene: false } }}
        renderTopRightUI={() => (
          <div className="topbar">
            <input className="title" defaultValue={nameOf(file)} title="Rename drawing"
              onBlur={(e) => rename(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && e.target.blur()} />
            <span className="status">{status}</span>
            <button onClick={goHome}>⌂ Home</button>
          </div>
        )}
      />
    </div>
  );
}
