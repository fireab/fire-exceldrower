# User guide

This guide is for people who installed fire-exceldrower from a release.
If you want to work on the code instead, see [DEVELOPMENT.md](DEVELOPMENT.md).

- [Install](#install)
- [Using the app](#using-the-app)
- [Your files](#your-files)
- [Let an AI agent draw (MCP)](#let-an-ai-agent-draw-mcp)
- [Update and uninstall](#update-and-uninstall)
- [Troubleshooting](#troubleshooting)

## Install

Download the file for your system from the
[Releases page](https://github.com/fireab/fire-exceldrower/releases):

| System | File |
| --- | --- |
| Windows 10 / 11 | `fire-exceldrower-<version>-setup.exe` |
| Ubuntu, Debian, Mint, Pop!_OS … | `fire-exceldrower_<version>_amd64.deb` |
| Any other Linux | `fire-exceldrower-<version>.AppImage` |

### Windows

Double-click `fire-exceldrower-<version>-setup.exe`. It installs for your user
only (no admin rights needed) and adds a Start menu and desktop shortcut.

The installer isn't code-signed, so Windows may show *"Windows protected your
PC"*. Click **More info → Run anyway**. This is normal for free open-source
apps.

The app is installed to:

```
C:\Users\<you>\AppData\Local\Programs\fire-exceldrower\fire-exceldrower.exe
```

The AI agent setup below needs this path.

### Linux: `.deb` (Ubuntu, Debian, Linux Mint, Pop!_OS …), recommended

```bash
sudo apt install ./fire-exceldrower_0.2.0_amd64.deb
```

Then open **fire-exceldrower** from your app menu, or run `fire-exceldrower` in
a terminal.

### Linux: AppImage (any distribution)

```bash
chmod +x fire-exceldrower-0.2.0.AppImage
```

```bash
./fire-exceldrower-0.2.0.AppImage
```

AppImages need FUSE 2. If it doesn't start and says `libfuse.so.2` is missing,
install it (on Ubuntu 24.04 and newer it is called `libfuse2t64`):

```bash
sudo apt install libfuse2t64
```

Keep the AppImage somewhere stable, such as `~/Applications/`. The AI agent
setup below needs its full path.

## Using the app

**Home screen.** This is the first thing you see.

- **+ New drawing** creates an empty drawing and opens it.
- **Open file…** opens any `.excalidraw` or `.json` drawing from anywhere on
  your computer. It is edited in place.
- **Recent** shows drawings changed in the last 7 days. **Older** shows the
  rest. Each card shows a preview.
- Click a card to open the drawing in a tab.
- Double-click its name (or click ✎) to rename it.
- Click 🗑 to move it to the Trash (Recycle Bin on Windows). You can restore it from there.

**Editor.**

- Draw with the toolbar at the top. It is the full Excalidraw editor: shapes,
  arrows, text, images, the hand-drawn look, and dark mode in the menu.
- **No save button.** Every change is saved automatically half a second after
  you stop. The top right corner says *Saving…* and then *Saved*.
- Rename the drawing in the box at the top right.
- A drawing opens zoomed so all of it fits the window. Scroll to move around,
  and use Ctrl + scroll to zoom.

**Tabs.** Every drawing you open gets a tab at the top of the window.

- Click a tab to switch, or press Ctrl+Tab (Ctrl+Shift+Tab goes backwards).
- **⌂** on the left goes to the home screen. **+** creates a new drawing.
- Close a tab with **×**, a middle click or Ctrl+W. The drawing is already
  saved, so nothing is lost.
- Each tab keeps its own undo history, zoom and position until you close it.
- Your tabs come back the next time you start the app. Undo history doesn't.

Useful Excalidraw shortcuts: `R` rectangle, `O` ellipse, `A` arrow, `T` text,
`V` select, `H` hand, Ctrl+Z undo, Shift+1 zoom to fit, `?` all shortcuts.

## Your files

Every drawing is a normal file in the `fire-exceldrower` folder inside your
Documents folder:

| System | Folder |
| --- | --- |
| Linux | `~/Documents/fire-exceldrower/` |
| Windows | `C:\Users\<you>\Documents\fire-exceldrower\` |

- Back them up, sync them (Dropbox, Syncthing, git …) or send them like any
  other file.
- They are standard `.excalidraw` files. They also open on
  [excalidraw.com](https://excalidraw.com) and in other Excalidraw apps.
- Use the editor's menu to export a PNG or SVG image.
- Uninstalling the app never deletes this folder.

To keep drawings somewhere else, start the app with the `FIRE_EXCELDROWER_DIR`
environment variable set to another folder:

```bash
FIRE_EXCELDROWER_DIR=~/Dropbox/drawings fire-exceldrower
```

On Windows, set it once with `setx FIRE_EXCELDROWER_DIR "D:\drawings"` in a
terminal, then restart the app.

## Let an AI agent draw (MCP)

fire-exceldrower includes an [MCP](https://modelcontextprotocol.io) server.
MCP is the standard way AI assistants such as Claude Code, Claude Desktop and
Cursor use outside tools. Once it is connected, you can ask your assistant
things like:

- *"List my drawings."*
- *"Create a drawing called Login flow showing browser → API → database."*
- *"Open the aws test drawing and add a Redis cache between Lambda and
  DynamoDB."*
- *"Read the Roadmap drawing and summarize it."*

The agent works directly on the files in your drawings folder. The app doesn't
need to be open. If it is open on the same drawing, you see the changes appear
live.

### The command

The installed app starts the MCP server when you run it with `--mcp`. You never
run this yourself: your AI assistant starts it when it needs it.

| You installed | Command | Arguments |
| --- | --- | --- |
| Windows | `C:\Users\<you>\AppData\Local\Programs\fire-exceldrower\fire-exceldrower.exe` | `--mcp` |
| Linux `.deb` | `fire-exceldrower` | `--mcp` |
| Linux AppImage | full path to the AppImage, e.g. `/home/you/Applications/fire-exceldrower-0.2.0.AppImage` | `--mcp` |

You don't need Node.js: the app brings its own runtime.

### Claude Code

```bash
claude mcp add fire-exceldrower -- fire-exceldrower --mcp
```

On Windows, use the full path (keep the quotes):

```
claude mcp add fire-exceldrower -- "C:\Users\<you>\AppData\Local\Programs\fire-exceldrower\fire-exceldrower.exe" --mcp
```

To make it available in every project, not just the current folder, add
`--scope user` after `add`. Check that it's connected:

```bash
claude mcp list
```

### Claude Desktop, Cursor, Windsurf and other apps

These apps use a JSON config file. Add this inside it. On Windows or with the
AppImage, put the app's full path in `command` instead (see the table above):

```json
{
  "mcpServers": {
    "fire-exceldrower": {
      "command": "fire-exceldrower",
      "args": ["--mcp"]
    }
  }
}
```

Where the file is:

| App | Config file |
| --- | --- |
| Claude Desktop | Settings → Developer → Edit Config (`claude_desktop_config.json`) |
| Cursor | `~/.cursor/mcp.json` (all projects) or `.cursor/mcp.json` (one project). On Windows `~` is `C:\Users\<you>`. |
| Windsurf | `~/.codeium/windsurf/mcp_config.json` |

On Windows, every `\` in a JSON path must be doubled:

```json
{
  "mcpServers": {
    "fire-exceldrower": {
      "command": "C:\\Users\\<you>\\AppData\\Local\\Programs\\fire-exceldrower\\fire-exceldrower.exe",
      "args": ["--mcp"]
    }
  }
}
```

If the file already has an `mcpServers` section, add only the
`"fire-exceldrower": { … }` part to it. Restart the app afterwards.

If you changed the drawings folder with `FIRE_EXCELDROWER_DIR`, give the MCP
server the same folder:

```json
"fire-exceldrower": {
  "command": "fire-exceldrower",
  "args": ["--mcp"],
  "env": { "FIRE_EXCELDROWER_DIR": "/home/you/Dropbox/drawings" }
}
```

### What the agent can do

List, create and read drawings. Add boxes, ellipses, diamonds and text. Connect
shapes with labeled arrows. Move, recolor, relabel and delete elements. Clear a
drawing. The full tool list is in [MCP.md](MCP.md).

Tips:

- Name the drawing in your request so the agent changes the right one.
- Agents draw simple box-and-arrow diagrams. Polish them by hand afterwards if
  you like.
- If you and the agent edit the same drawing at the same moment, the last save
  wins. Let the agent finish first.

## Update and uninstall

**Update.** Download the new release and install it the same way. Your
drawings stay where they are.

**Uninstall on Windows:** Settings → Apps → Installed apps → fire-exceldrower →
Uninstall.

**Uninstall the `.deb`:**

```bash
sudo apt remove fire-exceldrower
```

**Uninstall the AppImage:** delete the file.

Your drawings in `Documents/fire-exceldrower` are kept in every case. Delete
that folder yourself if you want them gone. Also remove the `fire-exceldrower`
entry from your AI assistant's MCP config. In Claude Code:

```bash
claude mcp remove fire-exceldrower
```

## Troubleshooting

| Problem | Fix |
| --- | --- |
| Linux: MCP server exits with `Missing X server or $DISPLAY` (agent runs over SSH or on a server) | Add `--ozone-platform=headless` to the arguments: `["--mcp", "--ozone-platform=headless"]`. |
| Windows says *"Windows protected your PC"* | The installer isn't code-signed. Click **More info → Run anyway**. |
| AppImage doesn't start: `libfuse.so.2` missing | `sudo apt install libfuse2t64` (older systems: `libfuse2`) |
| AI assistant says the server failed or isn't connected | Run `fire-exceldrower --mcp` in a terminal. It should wait silently (press Ctrl+C to stop). If it says *command not found*, use the full path: `/opt/fire-exceldrower/fire-exceldrower` for the `.deb`, the AppImage's path, or the `.exe` path on Windows. |
| Agent's changes don't show in the open drawing | Check that the app and the MCP server use the same folder (`FIRE_EXCELDROWER_DIR`). Going Home and reopening the drawing always shows the latest version. |
| A drawing is missing from the home screen | Only files in the drawings folder are listed. Use **Open file…** for files elsewhere, or move them into the folder. |
| Deleted a drawing by mistake | Restore it from the Trash (Recycle Bin on Windows). |

Found a bug? [Open an issue](https://github.com/fireab/fire-exceldrower/issues).
