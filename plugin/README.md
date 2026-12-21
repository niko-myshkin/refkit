# Refkit for Claude Code

Refkit is a visual workbench next to your coding agent. The agent builds chains of nodes on a canvas through MCP. You see every step, run the nodes and accept what the agent proposes. Everything is local and open source (MIT).

## Install as Claude Code plugin

You need Node.js 20 or newer, git and npm, and a Mac (Linux should work, Windows is not supported yet).

```text
/plugin marketplace add niko-myshkin/refkit
/plugin install refkit@refkit
```

Then, in Claude Code:

```text
/refkit open
```

The first run downloads the app to `~/.refkit/src` and installs its dependencies (a few minutes, once). Later runs start in seconds. The command starts the local server if it is not running and opens the list of canvases in your browser. Ask your agent to build something ("build a chain that turns these project files into a case study") and open the canvas it proposes; press Accept above the canvas, then run the nodes.

What the plugin adds:

- the MCP server `refkit` (tools to create a canvas and to propose nodes; the agent cannot run nodes or accept its own proposals);
- the skill `build-canvas`: how the agent assembles a chain on a canvas;
- the skill `case-study`: rules for turning project files into a product case;
- the command `/refkit open` (also `/refkit:open`), with an optional canvas id.

Your data lives in `~/.refkit/library` (plain files). Set `REFKIT_HOME` or `REFKIT_LIBRARY` to move it. The agent may only change the library after you set "Agent permissions" to Allowed in the agent panel; by default it asks first.

Try without installing, from a clone of this repository:

```text
claude --plugin-dir ./plugin
```

## Codex

v1 supports the MCP server only. Clone the repository and register the bundled server:

```text
codex mcp add refkit -- node /path/to/refkit/plugin/server/server.mjs
```

Open the canvas yourself with `bash plugin/bin/refkit-open.sh`. Codex has no equivalent of the skills and the command yet.

## Troubleshooting

- The server log is `~/.refkit/server.log`.
- A different port: `REFKIT_PORT=5180 /refkit open` (set it in your shell before you start Claude Code).
- Russian interface: `REFKIT_LANG=ru`.
- Remove everything: delete `~/.refkit` and run `/plugin uninstall refkit`.

## For developers

`node app/scripts/build-plugin.mjs` rebuilds `plugin/server/server.mjs` (one bundled file, no `node_modules` needed) and copies `app/shared/case-skill.md` into the `case-study` skill. Commit the result.
