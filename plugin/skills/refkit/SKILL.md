---
name: refkit
description: Open the Refkit canvas workbench (start the local server if needed). Use when the user says "open refkit", "show the canvas", "open the chain" or runs /refkit open, with an optional canvas id.
argument-hint: "[open] [canvas id]"
allowed-tools: Bash(bash ${CLAUDE_PLUGIN_ROOT}/bin/refkit-open.sh*)
---
# Refkit

Refkit is a visual workbench next to you. You build chains of nodes on a canvas through the `refkit` MCP tools, the owner sees every step, runs the nodes and accepts your proposals. See the skill `build-canvas` for how to build one.

When the user asks to open Refkit, or the arguments start with `open`:

1. Take the canvas id from the arguments, or from the last canvas you created or proposed to (`refkit:canvas/<id>`). No id: open the list of canvases.
2. Run `bash ${CLAUDE_PLUGIN_ROOT}/bin/refkit-open.sh <id>` (without the id for the list). The first run downloads the app and installs dependencies, which takes a few minutes; later runs take seconds. Tell the user that before you start.
3. Say in one line what was opened. If the script prints an error, show it as it is and stop.

Arguments: $ARGUMENTS
