// Small helpers to build Excalidraw elements without a browser.
// Used by the MCP server so AI agents can say "a box labeled API" instead of
// filling in ~30 Excalidraw fields by hand. Excalidraw fills in anything
// missing when it opens the file (its restore() step), so we keep this minimal.

import crypto from 'node:crypto';

const FONT_EXCALIFONT = 5;
const LINE_HEIGHT = 1.25;

const newId = () => crypto.randomBytes(10).toString('base64url');
const seed = () => crypto.randomInt(1, 2 ** 31);

function base(type, props) {
  return {
    id: newId(),
    type,
    x: 0,
    y: 0,
    width: 0,
    height: 0,
    angle: 0,
    strokeColor: '#1e1e1e',
    backgroundColor: 'transparent',
    fillStyle: 'solid',
    strokeWidth: 2,
    strokeStyle: 'solid',
    roughness: 1,
    opacity: 100,
    groupIds: [],
    frameId: null,
    roundness: null,
    seed: seed(),
    version: 1,
    versionNonce: seed(),
    isDeleted: false,
    boundElements: [],
    updated: Date.now(),
    link: null,
    locked: false,
    ...props,
  };
}

// Mark an element as changed so Excalidraw picks up the new version.
export function touch(el) {
  el.version = (el.version || 1) + 1;
  el.versionNonce = seed();
  el.updated = Date.now();
  return el;
}

// Rough text size; Excalidraw re-measures when the drawing is opened/edited.
export function measureText(text, fontSize) {
  const lines = String(text).split('\n');
  const longest = Math.max(...lines.map((l) => l.length), 1);
  return { width: Math.ceil(longest * fontSize * 0.6), height: Math.ceil(lines.length * fontSize * LINE_HEIGHT) };
}

export function text({ x = 0, y = 0, text: value, fontSize = 20, strokeColor, containerId = null }) {
  const size = measureText(value, fontSize);
  return base('text', {
    x, y, ...size,
    strokeColor: strokeColor || '#1e1e1e',
    text: String(value),
    originalText: String(value),
    fontSize,
    fontFamily: FONT_EXCALIFONT,
    textAlign: containerId ? 'center' : 'left',
    verticalAlign: containerId ? 'middle' : 'top',
    containerId,
    autoResize: true,
    lineHeight: LINE_HEIGHT,
  });
}

// rectangle | ellipse | diamond
export function shape({ type = 'rectangle', x = 0, y = 0, width = 160, height = 80, strokeColor, backgroundColor }) {
  return base(type, {
    x, y, width, height,
    strokeColor: strokeColor || '#1e1e1e',
    backgroundColor: backgroundColor || 'transparent',
    roundness: type === 'rectangle' ? { type: 3 } : { type: 2 },
  });
}

// Put a label inside a shape or on an arrow. Returns the new text element.
export function label(container, value, fontSize = 20) {
  const t = text({ text: value, fontSize, containerId: container.id, strokeColor: container.strokeColor });
  container.boundElements = [...(container.boundElements || []), { type: 'text', id: t.id }];
  placeLabel(container, t);
  return t;
}

export function placeLabel(container, t) {
  if (container.type === 'arrow') {
    const [, end] = container.points;
    t.x = container.x + end[0] / 2 - t.width / 2;
    t.y = container.y + end[1] / 2 - t.height / 2;
  } else {
    t.x = container.x + (container.width - t.width) / 2;
    t.y = container.y + (container.height - t.height) / 2;
  }
}

const center = (el) => ({ x: el.x + el.width / 2, y: el.y + el.height / 2 });

// Point where the line from the center of `el` towards `toward` leaves its box.
function edgePoint(el, toward, gap) {
  const c = center(el);
  const dx = toward.x - c.x;
  const dy = toward.y - c.y;
  if (!dx && !dy) return c;
  const sx = dx ? (el.width / 2 + gap) / Math.abs(dx) : Infinity;
  const sy = dy ? (el.height / 2 + gap) / Math.abs(dy) : Infinity;
  const s = Math.min(sx, sy, 1);
  return { x: c.x + dx * s, y: c.y + dy * s };
}

// Point the arrow from one element's edge to the other's.
export function routeArrow(arrow, from, to) {
  const gap = 6;
  const start = edgePoint(from, center(to), gap);
  const end = edgePoint(to, center(from), gap);
  arrow.x = start.x;
  arrow.y = start.y;
  arrow.points = [[0, 0], [end.x - start.x, end.y - start.y]];
  arrow.width = Math.abs(end.x - start.x);
  arrow.height = Math.abs(end.y - start.y);
}

export function arrow(from, to, { strokeColor } = {}) {
  const a = base('arrow', {
    strokeColor: strokeColor || '#1e1e1e',
    roundness: { type: 2 },
    points: [[0, 0], [0, 0]],
    lastCommittedPoint: null,
    startBinding: { elementId: from.id, focus: 0, gap: 6 },
    endBinding: { elementId: to.id, focus: 0, gap: 6 },
    startArrowhead: null,
    endArrowhead: 'arrow',
    elbowed: false,
  });
  routeArrow(a, from, to);
  from.boundElements = [...(from.boundElements || []), { type: 'arrow', id: a.id }];
  to.boundElements = [...(to.boundElements || []), { type: 'arrow', id: a.id }];
  return a;
}

// Short, readable description of a drawing for an AI agent.
export function summarize(scene) {
  const live = scene.elements.filter((e) => !e.isDeleted);
  const byId = new Map(live.map((e) => [e.id, e]));
  const labelOf = (el) => {
    const ref = (el.boundElements || []).find((b) => b.type === 'text');
    return ref ? byId.get(ref.id)?.text : undefined;
  };
  return live
    .filter((e) => !(e.type === 'text' && e.containerId)) // labels are shown on their shape
    .map((e) => {
      const out = { id: e.id, type: e.type, x: Math.round(e.x), y: Math.round(e.y), width: Math.round(e.width), height: Math.round(e.height) };
      if (e.type === 'text') out.text = e.text;
      const l = labelOf(e);
      if (l !== undefined) out.label = l;
      if (e.type === 'arrow') {
        out.from = e.startBinding?.elementId ?? null;
        out.to = e.endBinding?.elementId ?? null;
      }
      if (e.strokeColor !== '#1e1e1e') out.strokeColor = e.strokeColor;
      if (e.backgroundColor !== 'transparent') out.backgroundColor = e.backgroundColor;
      return out;
    });
}
