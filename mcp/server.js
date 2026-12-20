#!/usr/bin/env node
// MCP server for fire-exceldrower. Lets AI agents (Claude Code, Claude Desktop,
// Cursor, ...) list, read and draw in the same drawings the desktop app uses.
// If a drawing is open in the app, the app reloads it as soon as it changes.
//
// Run:  node mcp/server.js     (talks MCP over stdin/stdout)

import fs from 'node:fs';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';
import * as storage from '../shared/storage.js';
import * as el from '../shared/elements.js';

const server = new McpServer(
  { name: 'fire-exceldrower', version: '0.1.0' },
  {
    instructions: [
      'Draw diagrams in fire-exceldrower (Excalidraw) drawings.',
      'Coordinates are pixels; x grows right, y grows down. A typical box is 160x80.',
      'Leave about 140px between boxes so arrows and their labels fit.',
      'Workflow: create_drawing or list_drawings -> add_shapes (boxes) -> connect (arrows) -> read_drawing to check.',
      'Colors are CSS hex values, e.g. strokeColor "#1971c2", backgroundColor "#a5d8ff".',
    ].join('\n'),
  },
);

// ---- helpers ---------------------------------------------------------------

const ok = (data) => ({ content: [{ type: 'text', text: typeof data === 'string' ? data : JSON.stringify(data, null, 2) }] });
const fail = (message) => ({ content: [{ type: 'text', text: message }], isError: true });

function fileOf(name) {
  const file = storage.pathFor(name);
  if (!fs.existsSync(file)) throw new Error(`No drawing named "${storage.safeName(name)}". Use list_drawings to see names.`);
  return file;
}

// Load a drawing, let `change` edit it, save it, return what `change` returned.
function edit(name, change) {
  const file = fileOf(name);
  const scene = storage.readScene(file);
  scene.elements ||= [];
  const result = change(scene);
  storage.writeScene(file, scene);
  return result;
}

function find(scene, id) {
  const found = scene.elements.find((e) => e.id === id && !e.isDeleted);
  if (!found) throw new Error(`No element with id "${id}" in this drawing. Use read_drawing to see ids.`);
  return found;
}

// Wrap a tool handler so thrown errors become MCP error results.
const safe = (fn) => async (args) => {
  try {
    return ok(await fn(args));
  } catch (err) {
    return fail(err.message);
  }
};

// ---- tools -----------------------------------------------------------------

const drawing = z.string().describe('Drawing name, as shown by list_drawings');
const color = z.string().optional();

server.registerTool('list_drawings', {
  description: 'List all saved drawings, newest first.',
  inputSchema: {},
}, safe(() => {
  const list = storage.listDrawings().map((d) => ({ name: d.name, modified: new Date(d.modified).toISOString() }));
  return { folder: storage.drawingsDir(), drawings: list };
}));

server.registerTool('create_drawing', {
  description: 'Create a new empty drawing. Returns its final name (a number is added if the name is taken).',
  inputSchema: { name: z.string().describe('Name for the new drawing') },
}, safe(({ name }) => storage.createDrawing(name)));

server.registerTool('read_drawing', {
  description: 'Describe the elements of a drawing: id, type, position, size, label, and for arrows the ids they connect.',
  inputSchema: { drawing },
}, safe(({ drawing: name }) => el.summarize(storage.readScene(fileOf(name)))));

server.registerTool('add_shapes', {
  description: 'Add one or more shapes (rectangle, ellipse, diamond), optionally with a text label inside. Returns the new ids.',
  inputSchema: {
    drawing,
    shapes: z.array(z.object({
      type: z.enum(['rectangle', 'ellipse', 'diamond']).default('rectangle'),
      x: z.number(),
      y: z.number(),
      width: z.number().default(160),
      height: z.number().default(80),
      label: z.string().optional().describe('Text shown inside the shape'),
      strokeColor: color,
      backgroundColor: color,
    })).min(1),
  },
}, safe(({ drawing: name, shapes }) => edit(name, (scene) => shapes.map((s) => {
  const shape = el.shape(s);
  scene.elements.push(shape);
  if (s.label) scene.elements.push(el.label(shape, s.label));
  return { id: shape.id, type: shape.type, label: s.label };
}))));

server.registerTool('add_text', {
  description: 'Add free-standing text (a title or note). Returns the new id.',
  inputSchema: {
    drawing,
    x: z.number(),
    y: z.number(),
    text: z.string(),
    fontSize: z.number().default(20).describe('20 normal, 28 heading, 36 title'),
    strokeColor: color,
  },
}, safe(({ drawing: name, ...props }) => edit(name, (scene) => {
  const t = el.text(props);
  scene.elements.push(t);
  return { id: t.id };
})));

server.registerTool('connect', {
  description: 'Draw an arrow from one element to another (by id), optionally with a label. The arrow stays attached when shapes move in the app.',
  inputSchema: {
    drawing,
    from: z.string().describe('Id of the start element'),
    to: z.string().describe('Id of the end element'),
    label: z.string().optional(),
    strokeColor: color,
  },
}, safe(({ drawing: name, from, to, label, strokeColor }) => edit(name, (scene) => {
  const a = el.arrow(find(scene, from), find(scene, to), { strokeColor });
  scene.elements.push(a);
  if (label) scene.elements.push(el.label(a, label, 16));
  return { id: a.id };
})));

server.registerTool('update_element', {
  description: 'Move, resize, recolor or relabel an element. Only the fields you pass change. Attached arrows and labels follow.',
  inputSchema: {
    drawing,
    id: z.string(),
    x: z.number().optional(),
    y: z.number().optional(),
    width: z.number().optional(),
    height: z.number().optional(),
    label: z.string().optional().describe('New label text (shapes/arrows) or new text (text elements)'),
    strokeColor: color,
    backgroundColor: color,
  },
}, safe(({ drawing: name, id, label, ...props }) => edit(name, (scene) => {
  const target = find(scene, id);
  for (const [k, v] of Object.entries(props)) if (v !== undefined) target[k] = v;
  el.touch(target);

  if (label !== undefined) {
    if (target.type === 'text') {
      Object.assign(target, { text: label, originalText: label }, el.measureText(label, target.fontSize));
    } else {
      const ref = (target.boundElements || []).find((b) => b.type === 'text');
      const existing = ref && scene.elements.find((e) => e.id === ref.id);
      if (existing) {
        Object.assign(existing, { text: label, originalText: label }, el.measureText(label, existing.fontSize));
        el.touch(existing);
      } else {
        scene.elements.push(el.label(target, label, target.type === 'arrow' ? 16 : 20));
      }
    }
  }

  // Keep the label centered and attached arrows pointing at the shape.
  const byId = new Map(scene.elements.map((e) => [e.id, e]));
  for (const ref of target.boundElements || []) {
    const other = byId.get(ref.id);
    if (!other || other.isDeleted) continue;
    if (ref.type === 'text') el.placeLabel(target, el.touch(other));
    if (ref.type === 'arrow') {
      const from = byId.get(other.startBinding?.elementId);
      const to = byId.get(other.endBinding?.elementId);
      if (from && to) {
        el.routeArrow(el.touch(other), from, to);
        const lab = (other.boundElements || []).find((b) => b.type === 'text');
        if (lab && byId.get(lab.id)) el.placeLabel(other, byId.get(lab.id));
      }
    }
  }
  return { id, updated: true };
})));

server.registerTool('delete_elements', {
  description: 'Delete elements by id. Their labels go too; arrows attached to them are detached.',
  inputSchema: { drawing, ids: z.array(z.string()).min(1) },
}, safe(({ drawing: name, ids }) => edit(name, (scene) => {
  const gone = new Set(ids);
  // Labels of deleted elements go with them.
  for (const e of scene.elements) if (e.containerId && gone.has(e.containerId)) gone.add(e.id);
  scene.elements = scene.elements.filter((e) => !gone.has(e.id));
  for (const e of scene.elements) {
    if (e.boundElements) e.boundElements = e.boundElements.filter((b) => !gone.has(b.id));
    if (e.startBinding && gone.has(e.startBinding.elementId)) e.startBinding = null;
    if (e.endBinding && gone.has(e.endBinding.elementId)) e.endBinding = null;
  }
  return { deleted: [...gone] };
})));

server.registerTool('clear_drawing', {
  description: 'Remove every element from a drawing (the file itself is kept).',
  inputSchema: { drawing },
}, safe(({ drawing: name }) => edit(name, (scene) => {
  const count = scene.elements.length;
  scene.elements = [];
  return { removed: count };
})));

await server.connect(new StdioServerTransport());
