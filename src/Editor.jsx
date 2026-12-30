// Editor screen: one drawing, saved automatically to its file.
// Every open tab has its own Editor; only the `active` one is visible.
import React, { useEffect, useRef, useState } from 'react';
import { Excalidraw, restore, serializeAsJSON } from '@excalidraw/excalidraw';
import { nameOf } from './nameOf.js';

const SAVE_DELAY_MS = 500;
// On open, zoom so the whole drawing fits: content fills 90% of the window,
// but small drawings are never enlarged past 100%.
const FIT = { fitToViewport: true, viewportZoomFactor: 0.9, maxZoom: 1 };

export default function Editor({ file, active, onRenamed }) {
  const [initialData, setInitialData] = useState(null);
  const [error, setError] = useState(false);
  const [status, setStatus] = useState('Saved');
  const root = useRef(null);
  const apiRef = useRef(null);
  const [api, setApi] = useState(null);
  const fileRef = useRef(file);
  fileRef.current = file; // changes when the drawing is renamed
  const pending = useRef(null); // text waiting to be saved
  const lastSaved = useRef(null); // the drawing as last loaded or saved
  const timer = useRef(null);

  // Load the file once. When the tab closes, save and stop watching the file.
  useEffect(() => {
    window.fire.open(file)
      .then((text) => setInitialData(restore(JSON.parse(text), null, null)))
      .catch(() => setError(true));
    return () => {
      flush();
      window.fire.close(fileRef.current);
    };
  }, []);

  // Fit the drawing to the window once the canvas is ready.
  useEffect(() => {
    if (!api) return;
    const frame = requestAnimationFrame(() => {
      if (api.getSceneElements().length) api.scrollToContent(api.getSceneElements(), FIT);
    });
    return () => cancelAnimationFrame(frame);
  }, [api]);

  const focusCanvas = () => root.current?.querySelector('.excalidraw-container')?.focus();

  const flush = () => {
    clearTimeout(timer.current);
    if (pending.current === null) return;
    const text = pending.current;
    pending.current = null;
    lastSaved.current = text;
    window.fire.save(fileRef.current, text).then(() => setStatus('Saved'));
  };

  // Save when switching to another tab; take keyboard focus when switching here.
  useEffect(() => {
    if (active) focusCanvas();
    else flush();
  }, [active, api]);

  // Save before the window closes.
  useEffect(() => {
    const onUnload = () => {
      if (pending.current !== null) window.fire.saveSync(fileRef.current, pending.current);
    };
    window.addEventListener('beforeunload', onUnload);
    return () => window.removeEventListener('beforeunload', onUnload);
  }, []);

  // Reload when someone else (e.g. an AI agent via MCP) changes the file.
  useEffect(() => window.fire.onFileChanged((changed, text) => {
    const api = apiRef.current;
    if (!api || changed !== fileRef.current) return;
    const data = restore(JSON.parse(text), null, null);
    pending.current = null;
    if (data.files) api.addFiles(Object.values(data.files));
    api.updateScene({ elements: data.elements });
    lastSaved.current = serializeAsJSON(
      api.getSceneElementsIncludingDeleted(), api.getAppState(), api.getFiles(), 'local');
    setStatus('Saved');
  }), []);

  const onChange = (elements, appState, files) => {
    const text = serializeAsJSON(elements, appState, files, 'local');
    // The first call is the drawing as loaded: nothing to save yet.
    if (lastSaved.current === null) lastSaved.current = text;
    if (text === lastSaved.current) return;
    pending.current = text;
    setStatus('Saving…');
    clearTimeout(timer.current);
    timer.current = setTimeout(flush, SAVE_DELAY_MS);
  };

  const rename = async (value) => {
    const name = value.trim();
    if (!name || name === nameOf(fileRef.current)) return;
    flush();
    onRenamed(file, await window.fire.rename(file, name));
  };

  if (error) {
    return <div className="loading">Can't open this drawing. It may have been moved, deleted or damaged.</div>;
  }
  if (!initialData) return <div className="loading">Loading…</div>;

  return (
    <div className="editor" ref={root}>
      <Excalidraw
        initialData={initialData}
        excalidrawAPI={(a) => { apiRef.current = a; setApi(a); }}
        onChange={onChange}
        name={nameOf(file)}
        UIOptions={{ canvasActions: { loadScene: false } }}
        renderTopRightUI={() => (
          <div className="topbar">
            <input key={file} className="title" defaultValue={nameOf(file)} title="Rename drawing"
              onBlur={(e) => rename(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && focusCanvas()} />
            <span className="status">{status}</span>
          </div>
        )}
      />
    </div>
  );
}
