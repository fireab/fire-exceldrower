// End-to-end test: start the MCP server like an AI agent would and call its tools.
// Run with: npm test
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'fire-exceldrower-test-'));
let client;

const call = async (name, args = {}) => {
  const res = await client.callTool({ name, arguments: args });
  const text = res.content[0].text;
  if (res.isError) throw new Error(text);
  return JSON.parse(text);
};

before(async () => {
  client = new Client({ name: 'test', version: '1.0.0' });
  await client.connect(new StdioClientTransport({
    command: process.execPath,
    args: [path.join(import.meta.dirname, '..', 'mcp', 'server.js')],
    env: { ...process.env, FIRE_EXCELDROWER_DIR: dir },
  }));
});

after(async () => {
  await client.close();
  fs.rmSync(dir, { recursive: true, force: true });
});

test('lists the tools', async () => {
  const { tools } = await client.listTools();
  const names = tools.map((t) => t.name).sort();
  assert.deepEqual(names, ['add_shapes', 'add_text', 'clear_drawing', 'connect', 'create_drawing',
    'delete_elements', 'list_drawings', 'read_drawing', 'update_element']);
});

test('creates a drawing, draws a diagram and reads it back', async () => {
  const created = await call('create_drawing', { name: 'Flow' });
  assert.equal(created.name, 'Flow');
  assert.equal((await call('create_drawing', { name: 'Flow' })).name, 'Flow 2');

  const [a, b] = await call('add_shapes', {
    drawing: 'Flow',
    shapes: [
      { x: 0, y: 0, label: 'Client' },
      { type: 'ellipse', x: 300, y: 0, label: 'Server', backgroundColor: '#a5d8ff' },
    ],
  });
  await call('add_text', { drawing: 'Flow', x: 0, y: -60, text: 'My system', fontSize: 28 });
  const arrow = await call('connect', { drawing: 'Flow', from: a.id, to: b.id, label: 'HTTP' });

  const items = await call('read_drawing', { drawing: 'Flow' });
  const byId = Object.fromEntries(items.map((i) => [i.id, i]));
  assert.equal(byId[a.id].label, 'Client');
  assert.equal(byId[b.id].type, 'ellipse');
  assert.equal(byId[arrow.id].from, a.id);
  assert.equal(byId[arrow.id].to, b.id);
  assert.equal(byId[arrow.id].label, 'HTTP');
  assert.ok(items.some((i) => i.text === 'My system'));

  // The file is a normal Excalidraw file.
  const scene = JSON.parse(fs.readFileSync(path.join(dir, 'Flow.excalidraw'), 'utf8'));
  assert.equal(scene.type, 'excalidraw');
  assert.equal(scene.elements.length, 7); // 2 shapes + 2 labels + title + arrow + arrow label
});

test('moving a shape drags its arrow along; deleting detaches it', async () => {
  await call('create_drawing', { name: 'Move' });
  const [a, b] = await call('add_shapes', { drawing: 'Move', shapes: [{ x: 0, y: 0, label: 'A' }, { x: 300, y: 0 }] });
  const arrow = await call('connect', { drawing: 'Move', from: a.id, to: b.id });

  await call('update_element', { drawing: 'Move', id: b.id, y: 400, label: 'B' });
  let items = await call('read_drawing', { drawing: 'Move' });
  const ar = items.find((i) => i.id === arrow.id);
  assert.ok(ar.height > 300, 'arrow should now point down to the moved shape');
  assert.equal(items.find((i) => i.id === b.id).label, 'B');

  await call('delete_elements', { drawing: 'Move', ids: [a.id] });
  items = await call('read_drawing', { drawing: 'Move' });
  assert.equal(items.find((i) => i.id === a.id), undefined);
  assert.equal(items.find((i) => i.id === arrow.id).from, null);
});

test('gives clear errors for unknown drawings and ids', async () => {
  await assert.rejects(call('read_drawing', { drawing: 'Nope' }), /No drawing named "Nope"/);
  await call('create_drawing', { name: 'Err' });
  await assert.rejects(call('connect', { drawing: 'Err', from: 'x', to: 'y' }), /No element with id "x"/);
});

test('names cannot escape the drawings folder', async () => {
  const res = await call('create_drawing', { name: '../../etc/evil' });
  assert.ok(!res.name.includes('/'));
  assert.ok(fs.existsSync(path.join(dir, res.name + '.excalidraw')));
});
