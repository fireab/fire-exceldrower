// Checks that a packaged app works as an MCP server (`<app> --mcp`).
// Usage: node scripts/smoke-mcp.js <path to the app binary>
// Used by CI after packaging; uses a temporary drawings folder.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';

const app = process.argv[2];
if (!app) throw new Error('Usage: node scripts/smoke-mcp.js <path to app binary>');

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'fire-exceldrower-smoke-'));
const client = new Client({ name: 'smoke', version: '1.0.0' });
await client.connect(new StdioClientTransport({
  command: path.resolve(app),
  // CI has no screen and can't use Chromium's sandbox; MCP mode needs neither.
  args: ['--mcp', '--ozone-platform=headless', '--no-sandbox'],
  env: { ...process.env, FIRE_EXCELDROWER_DIR: dir },
}));

const res = await client.callTool({ name: 'create_drawing', arguments: { name: 'smoke' } });
if (res.isError) throw new Error(res.content[0].text);
if (!fs.existsSync(path.join(dir, 'smoke.excalidraw'))) throw new Error('drawing was not created');

await client.close();
fs.rmSync(dir, { recursive: true, force: true });
console.log('MCP smoke test passed:', app);
