---
name: build-canvas
description: How to build a chain of nodes on a Refkit canvas through the refkit MCP tools. Use when the user wants a tool, a pipeline or a chain on a canvas (research, copy, landing, post, case) or asks you to propose nodes.
---
# Build a chain on a Refkit canvas

You build, the owner sees and confirms. You cannot run nodes and you cannot accept your own proposals.

## Flow
1. Start a new canvas for a new request, even if a similar canvas exists; do not ask whether to reuse one. Change an existing canvas only when the owner names it. `refkit_create_canvas` (needs the library permission set to "Allowed"; otherwise ask the owner to create the canvas) and note the id.
2. `refkit_propose_canvas` with ops: `add_node`, `update_node`, `delete_node`, `connect`, `disconnect`. The owner presses Accept above the canvas, then runs the nodes (Run all goes left to right) and picks variants.
3. Read the canvas with `refkit_read` (`refkit:canvas/<id>`). If the owner already accepted, send a small diff proposal (`update_node` with only the changed fields); a pending proposal cannot be edited through MCP.
4. Say what you proposed in one line and that Accept and Run belong to the owner.

## Nodes
- `text`: owner's text input. Its title cannot be changed later; set `data.text`, optional `data.title`, `data.chips` (only names of real files the text came from, never tags: chips look like files). Facts go one per line as "Label: value", with a first line "Source: <file>"; the canvas shows them as cards.
- `agent`: runs a prompt on its inputs. `data`: `title`, `instr` (the prompt), `model: "claude-sonnet"`, `web: true` for web search, `pick: true` for variants the owner chooses from (end its prompt with: "Answer only as a numbered list, one item per variant, with no intro line and no headings."), `sized: true`, `fold: "entries" | "headings" | "lead"` for a short summary on the canvas (never together with `pick`: a folded node hides the variants).
- `screen`: draws a page. `designSystem`: `fluid`, `landing`, `brandbook`; `instr` says what to build from which inputs. Images come from a `group` marked `asAssets: true`.
- `image`: draws one picture.
- `group`: library material. `groupKind: "folder"` with `key` (folder id) and `name`, or `groupKind: "disk"` with an absolute `path`, `exclude` and `off` lists: Refkit reads the text files of that folder whole at run time (limit about 400 KB, markdown, txt, json). Use `disk` for big sources; proposals cannot carry more than about 100 KB of text.
- `frame`: a labelled stage that groups nodes: `label`, `hue`, `hug: true`, `members`.
- `connect {source, target}` checks types and cycles. Text, group, agent and screen nodes can feed agent and screen nodes.

## Layout
One horizontal line, left to right: inputs in a column on the left, then the chain, stage frames labelled "1 · Inputs", "2 · ...". Centre all nodes on one y (about 500), gaps about 120, widths 360 to 620, tall pages (screens) 900 wide. Put frames first in the ops list. Keep wires short: connect only what a node really reads.

## Writing prompts
- One job per node. Short prompts; shared rules go into one text node (a skill), not into every prompt.
- Say the output format exactly. When a screen node reads a text node, ask for plain labelled lines ("Hero headline: ..."), never markdown.
- Separate what is for the product from internal notes: ask the node that extracts facts for two buckets and tell the next nodes to use only the first.
- Facts only from the inputs; a missing fact becomes a marker for the owner, never an invented number, user or quote.
- Banner sizes for posts: LinkedIn 1200×627, X 1600×900.
- Facts about a project come from its passport (the short block at the top of its PRD) when it has one, not from older notes or library images. When the request is about the project in the working folder, read its PRD there first. Put the facts into one text node and cite the file. Library items can add look and style, not facts.
- Use `claude-sonnet` unless the owner says otherwise.

## Mind
- Never write to the owner's library without the permission; propose.
- Do not paste secrets or personal data into nodes.
- For a case study from project files see the skill `case-study`.
