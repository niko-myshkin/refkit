<p align="center">
  <img src=".github/assets/banner.jpg" alt="Refkit: the home screen with the greeting 'Ideas get bolder at night' and a timeline of saved references" width="100%">
</p>

<p align="center">
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-111110" alt="License: MIT"></a>
  <img src="https://img.shields.io/badge/status-beta-F97316" alt="Status: beta">
  <a href="https://niko-myshkin.github.io/refkit/"><img src="https://img.shields.io/badge/website-refkit-111110" alt="Website"></a>
  <a href="CONTRIBUTING.md"><img src="https://img.shields.io/badge/feedback-welcome-111110" alt="Feedback welcome"></a>
</p>

# Refkit

**A personal library with an agent.** [Website and interactive demo](https://niko-myshkin.github.io/refkit/). Drop in images, videos, articles, notes and links. The agent gives you the gist the way you like it, and your materials become chains on a canvas: references → style rules → brand directions → a screen, or an idea → market check → a landing page.

<p align="center">
  <img src=".github/assets/canvas.jpg" alt="A Refkit canvas: a moodboard feeds a style-rules step, which feeds brand directions, with the agent window on the right" width="100%">
</p>

> ## ⚠️ Beta
> Refkit is an early, unfinished beta that runs on your own Mac. Things will be rough. **I'm looking for honest feedback**: what worked, what confused you, what you'd use it for. Please [open a feedback issue](../../issues/new/choose) or start a [discussion](../../discussions). Thank you!

## What it does
- **One library for anything you save.** Links, images, videos, articles, notes, music. Every card keeps where it came from.
- **A canvas of connected steps.** Materials, agent steps, screens, choices. Run one step or the whole chain, pick a model per step, see every result and its versions.
- **Templates.** Brand directions from a moodboard, an idea check with market sources, a technique turned into a recipe, and more.
- **Find by meaning.** Build a concept graph over your cards and follow an idea from one card to the next.
- **Works with your agent.** A local MCP server lets Claude Code or Codex read your library, search it, and save into it. Edits are proposals you accept.
- **Memory that stays with you.** What the agent learns about how you work is stored as files in your library, not inside any one agent.
- **No autonomous background work.** Adding a material triggers a short automatic description and tags (a small model call on your subscription). Everything heavier (digests, the graph, chains, image steps) runs only when you press a button or ask your agent from Claude Code or Codex.

## Requirements
- **macOS** (some features use `sips`; Linux and Windows are not tested)
- **Node.js 20+** (developed on 22)
- **Google Chrome** installed (used headless to render screens and PDFs)
- **Claude Code and/or Codex CLI**, signed in. AI steps use your subscription; there is no API key and no cloud.
- Optional: `yt-dlp` for YouTube subtitles. Image generation currently works through Codex only.

## Install (about 5 minutes)

You need a Mac, Node.js 20+, Google Chrome and Claude Code or Codex, signed in (see Requirements).

### 1. The app and the Claude Code plugin
In Claude Code:
```text
/plugin marketplace add niko-myshkin/refkit
/plugin install refkit@refkit
/refkit open
```
The first run downloads the app to `~/.refkit/src` and installs its dependencies (a few minutes, once). After that it starts in seconds and opens in your browser. Your library lives in `~/.refkit/library`. More details: [`plugin/README.md`](plugin/README.md).

### 2. The Chrome extension (Collect)
One button saves the open page into Refkit.
1. Download `refkit-extension.zip` from the [v0.1.1-beta release](https://github.com/niko-myshkin/refkit/releases/tag/v0.1.1-beta) and unzip it.
2. Open `chrome://extensions`, turn on **Developer mode**, press **Load unpacked** and choose the unzipped folder.
3. Keep Refkit running. If it is not running, the extension queues what you save and sends it when the app is back.

The extension talks to `http://localhost:5173`. If you changed the port, set `{ base: "http://localhost:<port>" }` in the extension's `chrome.storage.local`.

### Without Claude Code (Codex, or just looking around)
```bash
git clone https://github.com/niko-myshkin/refkit.git
cd refkit/app
npm install
npm run dev
```
Open http://localhost:5173. You'll see the demo library (`library/`), so there is something to look at right away. The interface is in English; `VITE_LANG=ru npm run dev` switches it to Russian. To keep your own materials in a separate folder:
```bash
REFKIT_LIBRARY=~/RefkitLibrary npm run dev
```
Codex: `codex mcp add refkit -- node /path/to/refkit/plugin/server/server.mjs`. Build the extension yourself with `npm run ext:zip` in `app/`.

### Something went wrong?
The server log is `~/.refkit/server.log` for the plugin install. Open a [feedback or bug issue](../../issues/new/choose) and say where you got stuck. That is the most useful thing you can tell me.

## Connect your agent (MCP)
With the plugin, the connection is already set up. Without it, open the agent connection in the app and copy the ready command for Claude Code or Codex. After that your agent can search the library, follow concept links, read memory and canvases, and propose saves and edits. It cannot run nodes.

Saves from your agent are not instant. The agent puts the link in a queue and the running app picks it up within about a minute, fetches the page and makes the card. So keep Refkit running, and ask the agent to look again a minute later (`refkit_search`). Edits and new canvases from the agent wait for your Accept in the app.

To check the connection, ask your agent: "use refkit_overview". It should answer with the number of materials and the tags of your library.

## How it works, honestly
- It's a **local web app**: a Vite dev server plus a plugin that reads and writes files in the library folder and launches your agent CLI. Not a packaged app yet.
- Your library is plain files in one folder. Local storage does not mean local AI: when you run an AI step, its prompt and inputs go to your model provider through your agent.
- The demo's saved chain results are real recorded runs; running them again uses your agent.

## Demo library
About 50 cards, a few canvases with saved results, a graph. See [`library/README.md`](library/README.md) for sources and licenses. The moodboard contains screenshots of third-party sites that belong to their authors and are not MIT-licensed; they will be removed on request.

## Security
Refkit is a local tool **without authentication**. Please read this before using it with materials you care about.
- It listens on `127.0.0.1` only and refuses to start with `--host`. Do not expose it to a network. Requests from other websites open in your browser are blocked, but any program running on your computer can use it.
- Keep it stopped when you are not using it.
- Your agent reads the text of what you save and can search the web. A saved page can contain text that tries to steer the agent (prompt injection). Keep the permissions for web search and library changes on **ask**, and be careful with untrusted pages.
- When you run an AI step, prompts and inputs go to your model provider through your own CLI. Refkit reads `~/.codex/auth.json` only so Codex can sign in; it stores no API keys.
- The server fetches links you save, so it can reach addresses on your local network. Do not save links to internal services.
- Report vulnerabilities privately, see [SECURITY.md](SECURITY.md).

## License
MIT, see [LICENSE](LICENSE). Third-party notices: [NOTICE.md](NOTICE.md).
