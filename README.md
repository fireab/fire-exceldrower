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

## Install

Download the `.deb` or AppImage from the **Releases** page, then:

```bash
sudo apt install ./fire-exceldrower_0.1.0_amd64.deb
```

Open **fire-exceldrower** from your app menu. The **[User guide](docs/USER_GUIDE.md)**
covers the AppImage, everyday use, where files live and troubleshooting.

## Connect an AI agent (MCP)

The installed app is also an MCP server: `fire-exceldrower --mcp`. With Claude Code:

```bash
claude mcp add fire-exceldrower -- fire-exceldrower --mcp
```

Any other MCP client (Claude Desktop, Cursor, …), in its MCP config:

```json
{
  "mcpServers": {
    "fire-exceldrower": { "command": "fire-exceldrower", "args": ["--mcp"] }
  }
}
```

Then ask the agent things like *"Create a drawing called Architecture showing
user → API → database"*. Setup for each app is in the
[User guide](docs/USER_GUIDE.md#let-an-ai-agent-draw-mcp); every tool is in
[docs/MCP.md](docs/MCP.md).

## Run from source

You need Node.js 20+ and npm.

```bash
npm install
```

```bash
npm start
```

`npm start` builds the UI and opens the app. For development with hot reload, use `npm run dev`.
To use the MCP server from source, point your agent at `node /full/path/to/exceldrower/mcp/server.js`.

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

- [docs/USER_GUIDE.md](docs/USER_GUIDE.md) — install, everyday use, MCP setup, troubleshooting
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) — how the code is laid out and how the pieces talk
- [docs/MCP.md](docs/MCP.md) — MCP tools reference for agents and integrators
- [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md) — how to work on the project, add features, release

## License

MIT. The drawing editor is [Excalidraw](https://github.com/excalidraw/excalidraw)
(MIT, © Excalidraw contributors). fire-exceldrower is an independent project and
is not affiliated with Excalidraw.
