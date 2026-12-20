// `npm run dev`: start the Vite dev server (hot reload for the UI),
// then start Electron pointed at it. Closing the window stops both.
import { createServer } from 'vite';
import { spawn } from 'node:child_process';
import electron from 'electron';

const server = await createServer({ configFile: 'vite.config.js' });
await server.listen();
const url = server.resolvedUrls.local[0];
console.log(`UI dev server: ${url}`);

const app = spawn(electron, ['.'], {
  stdio: 'inherit',
  env: { ...process.env, VITE_DEV_URL: url },
});
app.on('close', async (code) => {
  await server.close();
  process.exit(code ?? 0);
});
