import React, { useState } from 'react';
import { createRoot } from 'react-dom/client';
import '@excalidraw/excalidraw/index.css';
import './styles.css';
import Home from './Home.jsx';
import Editor from './Editor.jsx';

// Load Excalidraw fonts from the app folder (see vite.config.js), not a CDN.
window.EXCALIDRAW_ASSET_PATH = new URL('./', location.href).href;

// Two screens: Home (list of drawings) and Editor (one open drawing).
function App() {
  const [file, setFile] = useState(null);
  return file
    ? <Editor key={file} file={file} onRenamed={setFile} onClose={() => setFile(null)} />
    : <Home onOpen={setFile} />;
}

createRoot(document.getElementById('root')).render(<App />);
