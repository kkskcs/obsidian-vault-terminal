# Vault Terminal

**English** | [한국어](./README.ko.md)

An embedded terminal for Obsidian that connects your notes directly to your CLI.

[![Obsidian 1.8.7+](https://img.shields.io/badge/Obsidian-1.8.7%2B-7c3aed?logo=obsidian&logoColor=white)](https://obsidian.md)
[![Platform](https://img.shields.io/badge/Desktop-macOS%20%7C%20Linux%20%7C%20Windows-2563eb)](#runtime-setup)
[![License: MIT](https://img.shields.io/badge/License-MIT-16a34a)](./LICENSE)

![Ask an AI CLI to search your vault. The answer comes back with clickable wikilinks in your Obsidian link color, and a click opens the note or an Excalidraw diagram.](docs/screenshots/hero.gif)

> Recorded with the Antigravity CLI (`agy`) running inside Vault Terminal. Any AI CLI that prints `[[wikilinks]]` works the same way. The `AGENTS.md` rule shown in the recording is what makes the agent cite notes as wikilinks.

## Why This Exists

I built Vault Terminal for myself. I wanted a daily driver inside my own vault without switching back and forth between Obsidian and an external terminal window.

When using AI with Obsidian, running an AI CLI directly in a real terminal and connecting that terminal to your notes works better than rebuilding a custom chat sidebar inside a plugin. Tools like Claude Code, Codex, Gemini CLI, and Antigravity CLI change every week. Instead of trying to copy them in a plugin UI, Vault Terminal runs the CLI you already use and connects it to your vault:

- Send the active note's path, selection, or full content straight to the terminal.
- Capture terminal output into your notes with colors and layout intact.
- Turn `[[wikilinks]]` printed by your AI agent into clickable links that open directly in Obsidian.

## Features

- **Native Obsidian integration**: Actions live in Obsidian's view header and `⋮` pane menu with no extra toolbar clutter, alongside live tab status dots, dynamic titles (`Terminal · <folder>`), and a hover details card.
- **Note → Terminal**: Insert the current note path (shell-escaped), selected text, or full note content via view header icons, Command Palette, right-click context menus (`file-menu` / `editor-menu`), or drag and drop.
- **Terminal → Note (`vault-terminal` codeblocks)**: Capture a drag-selected region or recent lines into your active note with exact ANSI colors and indentation preserved, and toggle any captured block between **Original Terminal View** and **Clean Plain Text View** with one click.
- **Clickable `[[wikilinks]]` & file paths**: `[[wikilink]]` outputs are highlighted live using your Obsidian theme's `--link-color` / `--link-color-hover` and open directly in Obsidian; existing local file paths open in your OS default app.
- **Fonts & themes**: One-click downloadable Nerd Fonts, monospace, and CJK fonts (20 total) with fallback font pairing, 37 built-in color profiles, and `Match Obsidian background` sync.
- **Cross-platform runtime**: Python PTY backend for macOS, Linux, and Windows (`pywinpty`), with per-device Python paths (`machineId`) and per-OS shell overrides.

## Step-by-Step Usage

### 1. Pair with AI Coding Agents (Claude Code, Codex, Gemini CLI, etc.)

This is the flow in the demo above: ask an agent to search your vault, then jump straight to the notes it cites.

1. Add the wikilink instruction to your vault's `AGENTS.md` / `CLAUDE.md` once. See [AI Agent Setup](#ai-agent-setup-agentsmd) for a ready-to-paste snippet.
2. *(Optional)* If your vault uses a *relative* or *absolute* **New link format**, click **Copy for AGENTS.md** under **Settings > Vault Terminal > General > AI Wikilink Guide** to get matching wording.
3. Run your agent in Vault Terminal and ask it to search or summarize notes.
4. Every note it cites as a wikilink lights up in your Obsidian link color. Click one to open the note, or click a regular file path (for example `out/chart.png` or `src/main.ts:42`) to open it in your OS default app.

### 2. Open & Monitor Terminals

1. Click the **Terminal** icon in the left ribbon, run **Open Vault Terminal** from the Command Palette (`Cmd/Ctrl+P`), or right-click any folder in the File Explorer and choose **Open terminal here**.
2. Watch the tab header for live status at a glance:
   - **Green dot**: Active terminal tab (steady).
   - **Gray dot**: Inactive idle tab.
   - **Pulsing amber dot**: Background terminal is actively streaming output.
   - **Steady amber dot**: Background terminal finished outputting while you were viewing another note (clears automatically when you return).
3. Hover over the terminal tab to inspect a quick status card (**Status**, **Title**, **Path**, **Shell**, **Profile**).

### 3. Send Note Context to Terminal (`Note → Terminal`)

Use the view header icons (top-right of the terminal pane) or right-click menus to feed context straight into your shell or AI CLI:

1. **Insert current note path** (`file-symlink` icon): Inserts the shell-escaped path of your active note.
2. **Insert selected text** (`quote` icon, or right-click selection → **Send selection to terminal**): Pastes your current editor selection using bracketed paste.
3. **Insert full note content** (`file-text` icon): Pastes the entire active note.
4. **Drag & Drop**: Drag any file or folder from Obsidian's File Explorer or Finder/Explorer into the terminal to insert its escaped path.

![Insert the current note path into the terminal, run a command, capture the output into a note, and toggle the captured block between terminal and plain-text view.](docs/screenshots/note-roundtrip.gif)

### 4. Capture Terminal Output to a Note (`Terminal → Note`)

The second half of the recording above shows this flow.

1. *(Optional)* Drag-select specific lines in the terminal. If nothing is selected, Vault Terminal captures the last `N` lines (configurable in **Settings > General**).
2. Click **Capture terminal output to note** (`file-plus-2` icon) in the view header.
3. A ```` ```vault-terminal ```` codeblock is appended to your active note, matching your terminal's theme, font, and ANSI colors.
4. Hover over the codeblock's top-right corner to:
   - **Toggle View** (`align-left` ↔ `terminal`): Switch between the **Original Terminal View** and **Clean Plain Text View** (ANSI stripped, common margin dedented).
   - **Copy** (`copy`): Copy the cleaned plain text to your clipboard.

### 5. Customize Fonts, Themes & Profiles

1. Open **Settings > Vault Terminal > General** to pick **System / Obsidian default** or download any of the 20 bundled monospace, Nerd Font, and CJK fonts (including JetBrains Mono NF, Fira Code NF, CaskaydiaCove NF, MesloLGS NF, Hack NF, Iosevka NF, Victor Mono NF, IBM Plex Mono, Geist Mono, D2Coding, Nanum Gothic Coding, Galmuri11, Noto Sans Mono, BIZ UDGothic, Noto Sans Mono CJK SC/TC, and more) with one click. You can also set a **Fallback font** (for example pairing `JetBrains Mono Nerd Font` with `D2Coding` or `Nanum Gothic Coding`, or `Terminess Nerd Font` with `Galmuri11`) for glyphs not covered by your primary font.
2. Open **Settings > Vault Terminal > Profile** to choose from 37 presets, customize ANSI 16 colors, or toggle **Match Obsidian background**.
3. Switch the profile of a single tab with the **Switch profile** (palette) icon in the view header. The choice is saved with the tab, and you can return to **Follow default** at any time. Tabs without their own choice follow **Default profile** in the settings.
4. Move the current terminal into its own window with the **Move this terminal to a new window** icon in the view header. The shell session keeps running.

![Switch a tab's color profile on the fly from the view header while keeping other tabs on the default profile.](docs/screenshots/customize.gif)

<details>
<summary>Available built-in color presets (37 total)</summary>

- **Dark (23)**: `vscode-dark` *(default)*, `ayu-mirage`, `catppuccin-mocha`, `catppuccin-macchiato`, `catppuccin-frappe`, `cobalt2`, `dracula`, `everforest-dark`, `github-dark`, `github-dark-dimmed`, `gruvbox-dark`, `kanagawa-wave`, `night-owl`, `nightfox`, `nord`, `one-dark`, `poimandres`, `rose-pine`, `selenized-dark`, `snazzy`, `solarized-dark`, `tokyo-night`, `tomorrow-night`
- **Light (8)**: `catppuccin-latte`, `github-light`, `gruvbox-light`, `one-light`, `rose-pine-dawn`, `selenized-light`, `solarized-light`, `tokyo-night-light`
- **Retro / Original (6)**: `amber`, `matrix`, `phosphor-blue`, `sakura`, `sunset`, `ocean2`

</details>

## AI Agent Setup (AGENTS.md)

AI coding agents only cite notes as `[[wikilinks]]` if you tell them to. Add the instruction below to the instruction file your agent loads automatically when you launch it from the vault root, once. The file name depends on the agent:

| Agent                                                                                                                             | File in the vault root |
| --------------------------------------------------------------------------------------------------------------------------------- | ---------------------- |
| Most agents (Codex, Antigravity CLI `agy`, Cursor, GitHub Copilot, Windsurf, Aider, and others that follow the shared convention) | `AGENTS.md`            |
| Claude Code                                                                                                                       | `CLAUDE.md`            |
| Cline / Roo Code                                                                                                                  | `.clinerules`          |

If your agent isn't listed, check its docs for the instruction file name. Create the file in the vault root if it doesn't exist yet, and paste this in. The **Copy for AGENTS.md** button in **Settings > Vault Terminal > General** copies the same text, adapted to your vault's **New link format** (Obsidian **Settings > Files and links**).

```markdown
# Vault Instructions

This directory is an Obsidian Vault.

## Note & File References
- When referencing files inside the vault (notes, diagrams, PDFs, images), always use Obsidian wikilinks with the shortest note name, for example `[[Note Name]]`, `[[Note Name#Heading]]` or `[[Note Name|Alias]]`.
- For files outside the vault, print clean file paths.

## Editing Rules
- Do not modify anything inside `.obsidian/` unless explicitly asked.
- Preserve existing frontmatter, tags, and `[[wikilinks]]` when editing notes.
- Keep note edits minimal and focused on the requested change.
```

> The first bullet is the one that matters. The rest are optional safety rules.

## Commands & Shortcuts

| Command / Shortcut | Description |
| --- | --- |
| `Open Vault Terminal` | Open a new terminal pane according to your Open Behavior setting |
| `Insert current note path to terminal` | Insert the active note's shell-escaped path |
| `Send selected text to terminal` | Paste the active editor selection into the terminal |
| `Send current note content to terminal` | Paste the active note's full content into the terminal |
| `Capture terminal output to note` | Append selected lines or recent output as a `vault-terminal` codeblock |
| `Clear terminal` | Clear the terminal screen (`⋮` menu, or `Cmd/Ctrl + Shift + K` inside the terminal) |
| `Cmd/Ctrl + F` (inside terminal) | Toggle in-terminal search bar (also in the `⋮` menu) |

## Installation

### Community Plugins (Recommended)

1. Open **Settings > Community plugins > Browse** in Obsidian.
2. Search for **Vault Terminal** (or open [the Community Directory listing](https://obsidian.md/plugins?id=vault-terminal-for-ai)).
3. Click **Install**, then **Enable**.

### Manual Installation

1. Download `main.js`, `styles.css`, and `manifest.json` from the latest release (or build from source).
2. Place them in `<YourVault>/.obsidian/plugins/vault-terminal-for-ai/`.
3. Reload Obsidian and enable **Vault Terminal** in **Settings > Community plugins**.

## Runtime Setup

Vault Terminal uses a lightweight Python helper to create PTY shell sessions.

If the terminal cannot start, Vault Terminal displays a runtime dialog with a shortcut to **Settings > Vault Terminal > Runtime** and this guide.

Python is resolved in this order:

1. `Settings > Vault Terminal > Runtime > Python path` (stored per device)
2. `VAULT_TERMINAL_PYTHON` environment variable
3. Windows: `python3`, `python`, `py` (verified with `pywinpty`)
4. macOS: `python3`, `/opt/homebrew/bin/python3`, `/usr/local/bin/python3`
5. Linux: `python3`

### macOS

Run these commands in the **Terminal** app (not inside Obsidian).

1. Check whether Python 3 is already installed:
   ```sh
   python3 --version
   ```
2. If it is missing, install it:
   ```sh
   xcode-select --install
   # or
   brew install python
   ```
3. Reopen Obsidian.

### Linux

Run these commands in your system **terminal** (not inside Obsidian).

1. Check whether Python 3 is already installed:
   ```sh
   python3 --version
   ```
2. If it is missing, install it with your distribution's package manager:
   ```sh
   sudo apt install python3   # Debian / Ubuntu
   sudo dnf install python3   # Fedora
   sudo pacman -S python      # Arch
   ```
3. Reopen Obsidian.

### Windows

Run these commands in **PowerShell** (not inside Obsidian).

1. Check whether Python 3 is already installed:
   ```powershell
   python3 --version
   ```
2. If it is missing, install it, then reopen PowerShell:
   ```powershell
   winget install Python.PythonInstallManager
   ```
   *(If you install from [python.org](https://www.python.org/downloads/windows/) instead, check **Add python.exe to PATH** in the installer.)*
3. Install `pywinpty`:
   ```powershell
   python3 -m pip install pywinpty
   ```
4. Reopen Obsidian.

If you have a legacy Python install (3.13 or earlier) that only provides `py`, set **Python path** to `py` in **Settings > Vault Terminal > Runtime**.

## Development

```sh
npm install
npm test          # Run TypeScript & Python tests
npm run build     # Type-check and build dist/
npm run link-vault -- "/path/to/your/vault"
npm run pack      # Package release zip
```

## License

[MIT](./LICENSE)

## Credits & Licenses

Vault Terminal is built on open-source software. Full attribution and license texts are in [THIRD_PARTY_NOTICES.md](./THIRD_PARTY_NOTICES.md).

- **Terminal UI**: [xterm.js](https://github.com/xtermjs/xterm.js) and its add-ons (MIT)
- **ANSI rendering / device ID**: [ansi_up](https://github.com/drudru/ansi_up), [node-machine-id](https://github.com/automation-stack/node-machine-id) (MIT)
- **Windows PTY**: [pywinpty](https://pypi.org/project/pywinpty/) (MIT, installed separately)
- **Fonts**: not bundled. Downloaded on request from [Nerd Fonts](https://github.com/ryanoasis/nerd-fonts), [Google Fonts](https://github.com/google/fonts), [Noto CJK](https://github.com/notofonts/noto-cjk), [Geist](https://github.com/vercel/geist-font), [D2Coding](https://github.com/naver/d2codingfont), and [Galmuri](https://github.com/quiple/galmuri), each under its own license (see [THIRD_PARTY_NOTICES.md](./THIRD_PARTY_NOTICES.md)).
- **Color presets**: values from the MIT-licensed [iTerm2-Color-Schemes](https://github.com/mbadolato/iTerm2-Color-Schemes) collection, credited per theme (Dracula, Nord, Catppuccin, Gruvbox, Solarized, Tokyo Night, and more) in [THIRD_PARTY_NOTICES.md](./THIRD_PARTY_NOTICES.md#terminal-color-presets).
