# 🔥 fire-exceldrower

A free, offline whiteboard app for Linux, built on the open-source
[Excalidraw](https://github.com/excalidraw/excalidraw) editor — plus an
**MCP server** so AI agents (Claude Code, Claude Desktop, Cursor, …) can draw in
your drawings too.

- **Your files, on your disk.** Every drawing is a normal `.excalidraw` file in
  `~/Documents/fire-exceldrower/`. They also open in excalidraw.com.
- **Autosave.** No save button: changes are written half a second after you stop.
- **Home screen.** New drawing, recent drawings (last 7 days) and older ones,
  with previews. Rename or move to trash from the card.
- **Open any file** with *Open file…* (`.excalidraw` or `.json`).
- **AI agents can draw.** Point an agent at the MCP server; if the drawing is
  open in the app, you watch it update live.

## Quick start

You need Node.js 20+ and npm.

```bash
npm install
```

```bash
npm start
```

`npm start` builds the UI and opens the app. For development with hot reload, use `npm run dev`.

## Connect an AI agent (MCP)

The MCP server is `mcp/server.js`. Run it with Node; agents start it for you.

**Claude Code:**

```bash
claude mcp add fire-exceldrower -- node /full/path/to/exceldrower/mcp/server.js
```

**Any other MCP client** (Claude Desktop, Cursor, …) — add to its MCP config:

```json
{
  "mcpServers": {
    "fire-exceldrower": {
      "command": "node",
      "args": ["/full/path/to/exceldrower/mcp/server.js"]
    }
  }
}
```

**Installed from the `.deb`** (no Node.js needed; the app runs its own copy of the server):

```json
{
  "mcpServers": {
    "fire-exceldrower": {
      "command": "/opt/fire-exceldrower/fire-exceldrower",
      "args": ["/opt/fire-exceldrower/resources/app.asar/mcp/server.js"],
      "env": { "ELECTRON_RUN_AS_NODE": "1" }
    }
  }
}
```

Then ask the agent things like *"Create a drawing called Architecture showing
user → API → database"*. See [docs/MCP.md](docs/MCP.md) for every tool.

## Build a Linux package

```bash
npm run dist
```

This makes an AppImage and a `.deb` in `release/`. Install the `.deb` with
`sudo apt install ./release/fire-exceldrower_0.1.0_amd64.deb`, or make the
AppImage executable (`chmod +x`) and run it.

## Commands

| Command | What it does |
| --- | --- |
| `npm start` | Build the UI and run the app |
| `npm run dev` | Run the app with hot reload for the UI |
| `npm test` | Run the MCP server tests |
| `npm run mcp` | Start the MCP server by hand (stdio) |
| `npm run dist` | Build AppImage + `.deb` into `release/` |
| `npm run icons` | Re-render the app icon PNGs from `build/icon.svg` |

## Settings

| Environment variable | Default | Meaning |
| --- | --- | --- |
| `FIRE_EXCELDROWER_DIR` | `~/Documents/fire-exceldrower` | Where drawings are saved (app and MCP server) |

If you change it, set it for both the app and the MCP server so they see the same files.

## Documentation

- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) — how the code is laid out and how the pieces talk
- [docs/MCP.md](docs/MCP.md) — MCP tools reference for agents and integrators
- [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md) — how to work on the project, add features, release

## License

MIT. The drawing editor is [Excalidraw](https://github.com/excalidraw/excalidraw)
(MIT, © Excalidraw contributors). fire-exceldrower is an independent project and
is not affiliated with Excalidraw.
