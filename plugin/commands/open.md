---
description: Open Refkit (starts the local server if it is not running). Optional canvas id.
argument-hint: "[canvas id]"
allowed-tools: Bash(bash ${CLAUDE_PLUGIN_ROOT}/bin/refkit-open.sh*)
---
Open Refkit for the user. Run `bash ${CLAUDE_PLUGIN_ROOT}/bin/refkit-open.sh $ARGUMENTS` (the argument is an optional canvas id such as `ref-1234567890`; without it the list of canvases opens). The first run downloads the app and installs dependencies, which takes a few minutes: say so before you start. Then report in one line what was opened, or show the script's error unchanged.
