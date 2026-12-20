# MCP server reference

`mcp/server.js` is a [Model Context Protocol](https://modelcontextprotocol.io)
server over stdio. It works on the same drawings folder as the app
(`FIRE_EXCELDROWER_DIR`, default `~/Documents/fire-exceldrower`). The app does
not need to be running; if it is and the drawing is open, it reloads live.

Setup is in the [README](../README.md#connect-an-ai-agent-mcp). The installed
app ships the server too: run its binary with `ELECTRON_RUN_AS_NODE=1` and the
path `resources/app.asar/mcp/server.js`, so users don't need Node.js.

## Concepts

- A **drawing** is referred to by its **name** (the file name without
  `.excalidraw`), as returned by `list_drawings` / `create_drawing`.
- Every element has an **id**. Tools that add things return ids; use them with
  `connect`, `update_element` and `delete_elements`. `read_drawing` lists them.
- **Coordinates** are pixels. `x` grows to the right, `y` grows down. A typical
  box is 160×80; leave about 140px between boxes for arrows and labels.
- **Colors** are CSS hex strings. Good Excalidraw-style fills: `#a5d8ff` (blue),
  `#b2f2bb` (green), `#ffec99` (yellow), `#ffc9c9` (red), `#d0bfff` (purple).

## Tools

| Tool | Input | Returns |
| --- | --- | --- |
| `list_drawings` | — | `{ folder, drawings: [{ name, modified }] }`, newest first |
| `create_drawing` | `name` | `{ name, path }` — a number is added if the name is taken |
| `read_drawing` | `drawing` | list of `{ id, type, x, y, width, height, label?, text?, from?, to?, colors? }` |
| `add_shapes` | `drawing`, `shapes: [{ type?, x, y, width?, height?, label?, strokeColor?, backgroundColor? }]` | `[{ id, type, label }]` |
| `add_text` | `drawing`, `x`, `y`, `text`, `fontSize?`, `strokeColor?` | `{ id }` |
| `connect` | `drawing`, `from`, `to`, `label?`, `strokeColor?` | `{ id }` of the arrow |
| `update_element` | `drawing`, `id`, any of `x, y, width, height, label, strokeColor, backgroundColor` | `{ id, updated }` |
| `delete_elements` | `drawing`, `ids` | `{ deleted }` (includes labels removed with them) |
| `clear_drawing` | `drawing` | `{ removed }` |

`type` for shapes is `rectangle` (default), `ellipse` or `diamond`.
`fontSize`: 20 normal, 28 heading, 36 title.

Errors (unknown drawing or id) come back as MCP error results with a message
that says what to do next.

## Example session

```text
create_drawing   { "name": "Login flow" }
add_shapes       { "drawing": "Login flow", "shapes": [
                     { "type": "ellipse", "x": 0,   "y": 0, "label": "User" },
                     { "x": 300, "y": 0, "label": "Login page", "backgroundColor": "#a5d8ff" },
                     { "type": "diamond", "x": 600, "y": -20, "width": 180, "height": 120, "label": "Valid?" } ] }
connect          { "drawing": "Login flow", "from": "<User id>", "to": "<Login page id>", "label": "opens" }
connect          { "drawing": "Login flow", "from": "<Login page id>", "to": "<Valid? id>" }
read_drawing     { "drawing": "Login flow" }
```

## Adding a tool

1. Add a `server.registerTool(...)` block in `mcp/server.js`. Use `edit(name, scene => …)`
   to change a drawing and `safe(...)` so errors become readable messages.
2. If it builds new kinds of elements, put the builder in `shared/elements.js`.
3. Add a test in `test/mcp.test.js` and update the tool list test.
4. Add the tool to the table above.
