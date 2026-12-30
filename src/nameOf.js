// Drawing name shown in the UI: the file name without folder or extension.
// Handles both / (Linux) and \ (Windows) paths.
export const nameOf = (file) => file.split(/[\\/]/).pop().replace(/\.(excalidraw|json)$/i, '');
