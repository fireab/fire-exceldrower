// Renders build/icon.svg into the PNG sizes Linux desktops use.
// Run: npm run icons   (uses Electron, already a dev dependency)
//
// Output:
//   build/icons/<size>x<size>.png  -> used by electron-builder for .deb/AppImage
//   build/icon.png                 -> 512px, generic fallback
//   electron/icon.png              -> 256px, window/taskbar icon when running from source
import { app, BrowserWindow } from 'electron';
import fs from 'node:fs';
import path from 'node:path';

const SIZES = [16, 24, 32, 48, 64, 128, 256, 512];
const root = path.join(import.meta.dirname, '..');
const svg = fs.readFileSync(path.join(root, 'build', 'icon.svg'), 'utf8');

app.whenReady().then(async () => {
  const win = new BrowserWindow({ show: false });
  await win.loadURL('about:blank');
  // Draw the SVG onto a canvas at each size; the browser does the anti-aliasing.
  const pngs = await win.webContents.executeJavaScript(`(async () => {
    const img = new Image();
    img.src = 'data:image/svg+xml;base64,' + ${JSON.stringify(Buffer.from(svg).toString('base64'))};
    await img.decode();
    const out = {};
    for (const size of ${JSON.stringify(SIZES)}) {
      const c = document.createElement('canvas');
      c.width = c.height = size;
      const ctx = c.getContext('2d');
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(img, 0, 0, size, size);
      out[size] = c.toDataURL('image/png').split(',')[1];
    }
    return out;
  })()`);

  const dir = path.join(root, 'build', 'icons');
  fs.mkdirSync(dir, { recursive: true });
  for (const [size, b64] of Object.entries(pngs)) {
    fs.writeFileSync(path.join(dir, `${size}x${size}.png`), Buffer.from(b64, 'base64'));
  }
  fs.copyFileSync(path.join(dir, '512x512.png'), path.join(root, 'build', 'icon.png'));
  fs.copyFileSync(path.join(dir, '256x256.png'), path.join(root, 'electron', 'icon.png'));
  console.log(`Wrote ${SIZES.length} sizes to build/icons/`);
  app.quit();
});
