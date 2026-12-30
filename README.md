<div align="center">

<img src="build/icon.svg" width="96" alt="fire-exceldrower icon">

# fire-exceldrower

**A free, offline whiteboard for Linux and Windows that AI agents can draw on too.**

Built on the open-source [Excalidraw](https://github.com/excalidraw/excalidraw) editor.
Your drawings are plain files on your disk. No account, no cloud, no subscription.

![Platforms: Linux and Windows](https://img.shields.io/badge/platforms-Linux%20%7C%20Windows-orange)
![MCP server included](https://img.shields.io/badge/MCP-server%20included-blueviolet)
![License: MIT](https://img.shields.io/badge/license-MIT-green)

[**Download**](https://github.com/fireab/fire-exceldrower/releases/latest) ·
[User guide](docs/USER_GUIDE.md) ·
[Connect an AI agent](#let-ai-agents-draw-mcp) ·
[Report a bug](https://github.com/fireab/fire-exceldrower/issues)

<img src="docs/images/editor.png" alt="The fire-exceldrower editor showing an AWS chat app architecture diagram" width="900">

</div>

## Features

- ✏️ **The full Excalidraw editor:** hand-drawn shapes, arrows, text, images,
  libraries, dark mode, PNG/SVG export.
- 💾 **Autosave:** there is no save button. Every change is saved half a second
  after you stop.
- 🗂️ **Home screen:** your recent drawings (last 7 days) and older ones, with
  previews. Rename them, or send them to the Trash (Recycle Bin on Windows).
- 📑 **Tabs:** keep several drawings open and switch with a click or Ctrl+Tab.
  Each keeps its own undo history and zoom.
- 📁 **Your files, on your disk:** every drawing is a normal `.excalidraw` file
  in `Documents/fire-exceldrower`. Back them up, sync them, or open them on
  excalidraw.com.
- 🤖 **AI agents can draw:** a built-in [MCP](https://modelcontextprotocol.io)
  server lets Claude Code, Claude Desktop, Cursor and other AI tools create and
  edit drawings. If the drawing is open, you watch it change live.
- 🔌 **Works offline:** nothing is sent anywhere.

<div align="center">
<img src="docs/images/home.png" alt="The home screen with recent and older drawings" width="900">
</div>

## Download and install

Get the latest version from the
[**Releases page**](https://github.com/fireab/fire-exceldrower/releases/latest).

| System | File | How to install |
| --- | --- | --- |
| **Windows** 10 / 11 | `fire-exceldrower-<version>-setup.exe` | Double-click it. If Windows says *"Windows protected your PC"*, click **More info → Run anyway** (the app isn't code-signed). |
| **Ubuntu, Debian, Mint, Pop!_OS** | `fire-exceldrower_<version>_amd64.deb` | `sudo apt install ./fire-exceldrower_<version>_amd64.deb` |
| **Any other Linux** | `fire-exceldrower-<version>.AppImage` | `chmod +x` it, then run it. Needs `libfuse2`. |

Then open **fire-exceldrower** from your app menu or Start menu. The
[User guide](docs/USER_GUIDE.md) covers everyday use, where files live,
updating, uninstalling and troubleshooting.

## Let AI agents draw (MCP)

The installed app also works as an MCP server: run it with `--mcp` and it
serves your drawings over stdio instead of opening a window. You don't need
Node.js or anything else.

**Claude Code** (Linux, `.deb`):

```bash
claude mcp add fire-exceldrower -- fire-exceldrower --mcp
```

**Claude Desktop, Cursor, Windsurf and others:** add this to the app's MCP
config file:

```json
{
  "mcpServers": {
    "fire-exceldrower": { "command": "fire-exceldrower", "args": ["--mcp"] }
  }
}
```

On **Windows** or with the **AppImage**, use the app's full path as the
command, for example
`C:\Users\<you>\AppData\Local\Programs\fire-exceldrower\fire-exceldrower.exe`.
The [User guide](docs/USER_GUIDE.md#let-an-ai-agent-draw-mcp) has exact steps
for each AI app.

Then just ask:

> *"Create a drawing called Login flow showing browser → API → database."*
>
> *"Open the AWS chat app drawing and add a Redis cache between Lambda and DynamoDB."*
>
> *"Read my Roadmap drawing and summarize it."*

The agent can list, create and read drawings. It can add boxes, ellipses,
diamonds and text, connect shapes with labeled arrows, and move, recolor,
relabel or delete elements. See the [MCP tool reference](docs/MCP.md).

## Build from source

You need [Node.js](https://nodejs.org) 20 or newer.

```bash
git clone https://github.com/fireab/fire-exceldrower.git
```

```bash
cd fire-exceldrower && npm install
```

```bash
npm start
```

| Command | What it does |
| --- | --- |
| `npm start` | Build the UI and run the app |
| `npm run dev` | Run the app with hot reload for the UI |
| `npm test` | Run the MCP server tests |
| `npm run mcp` | Start the MCP server from source (`node mcp/server.js`) |
| `npm run dist` | Build the Linux AppImage and `.deb` into `release/` |
| `npm run dist:win` | Build the Windows installer into `release/` (on Linux this needs Wine) |
| `npm run smoke -- <app>` | Check that a packaged app works as an MCP server |
| `npm run icons` | Re-render the app icon PNGs from `build/icon.svg` |

**Releases are automatic.** Every push to `master` is built and tested on
Linux and Windows by GitHub Actions. When `version` in `package.json` is new,
the workflow also publishes a GitHub release with all the packages. See
[Releasing](docs/DEVELOPMENT.md#releasing).

### Settings

| Environment variable | Default | Meaning |
| --- | --- | --- |
| `FIRE_EXCELDROWER_DIR` | `~/Documents/fire-exceldrower` | Where drawings are saved. Set the same value for the app and the MCP server. |

## Documentation

| Document | For |
| --- | --- |
| [User guide](docs/USER_GUIDE.md) | Installing, everyday use, AI agent setup, troubleshooting |
| [MCP reference](docs/MCP.md) | Every MCP tool, for agent builders and integrators |
| [Architecture](docs/ARCHITECTURE.md) | How the code is laid out and how the pieces talk |
| [Development](docs/DEVELOPMENT.md) | Working on the code, testing, packaging, releasing |

## Contributing

Issues and pull requests are welcome. The project aims to stay small and easy
to maintain:

- Plain JavaScript and few dependencies. No clever abstractions.
- One commit per feature or fix, with a clear message.
- Update `README.md` and `docs/` in the same commit as the change they describe.
- Run `npm test` before you push. CI runs it on Linux and Windows.

Start with [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) and
[docs/DEVELOPMENT.md](docs/DEVELOPMENT.md).

## License

[MIT](LICENSE). The drawing editor is
[Excalidraw](https://github.com/excalidraw/excalidraw) (MIT, © Excalidraw
contributors). fire-exceldrower is an independent project and is not
affiliated with Excalidraw.
