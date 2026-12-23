#!/usr/bin/env node
// Локальный MCP Refkit (R16, прожарка 01_strategy/grill-mcp.md): твой агент (Claude Code, Codex, любой MCP-клиент)
// получает библиотеку и память о тебе. Читает папку библиотеки напрямую — работает и без запущенного Refkit.
// Меняет библиотеку только по правам (library/permissions.json, идея 53): добавление — в очередь, Refkit разложит сам;
// строки памяти и правки — предложением, подтверждаешь в Refkit.
//
// Подключить:
//   claude mcp add refkit -- node /путь/к/Refkit/app/mcp/server.mjs
//   codex mcp add refkit -- node /путь/к/Refkit/app/mcp/server.mjs
// Другая папка библиотеки — переменная REFKIT_LIBRARY.
import { isRunnable, mcpLabel } from '../shared/canvas-nodes.mjs'
import { applyOps } from '../shared/canvas-graph.mjs'
import { OP_NAMES, opsDoc } from '../shared/canvas-ops-spec.mjs'
import { resultForAgent } from '../shared/canvas-result.mjs'
import { appendFileSync, copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs'
import { basename, extname, join } from 'node:path'
import { homedir } from 'node:os'
import { imageFileProblem, withBoard } from '../shared/inbox-file.mjs'
import { addSpace, canvasMeta, findSpace, freeId } from '../shared/spaces.mjs'
import { queryStems } from '../src/lib/stem.mjs'
import { conceptKey, derive, find as findInGraph, neighbours, path as graphPath } from '../src/lib/graph-core.mjs'
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js'
import { z } from 'zod'

// Папка библиотеки: REFKIT_LIBRARY, иначе library/ рядом с репо (разработка), иначе ~/.refkit/library (плагин Claude Code: репо рядом нет)
const repoLibrary = join(import.meta.dirname, '..', '..', 'library')
// REFKIT_BUNDLED подставляет сборка плагина (scripts/build-plugin.mjs): собранный файл никогда не читает library/ репозитория (это личные данные)
const library = process.env.REFKIT_LIBRARY ?? (process.env.REFKIT_BUNDLED !== '1' && existsSync(join(repoLibrary, 'folders.json')) ? repoLibrary : join(process.env.REFKIT_HOME ?? join(homedir(), '.refkit'), 'library'))
// Saves the agent made that the app has not turned into cards yet (it reads the queue once a minute)
const queuedCount = () => { try { return readFileSync(join(library, '.queue.jsonl'), 'utf8').split('\n').filter(Boolean).length } catch { return 0 } }
try { mkdirSync(library, { recursive: true }) } catch { /* нет прав: ошибки покажут сами вызовы */ }
const readJson = (file, fallback) => { try { return JSON.parse(readFileSync(join(library, file), 'utf8')) } catch { return fallback } }
const writeJson = (file, value) => writeFileSync(join(library, file), JSON.stringify(value, null, 2) + '\n')

// ── Чтение ──────────────────────────────────────────────────────────────────
// v2: материал лежит в одном space (folders.json, meta.folder; без папки — «Входящие»); старые подборки (boards) — для v1.
// «Места» материала — его space и подборки; поиск и refkit_board понимают и то и другое
const spaceOf = (meta) => { const folders = readJson('folders.json', []); return (folders.find((item) => item.id === meta.folder) ?? folders.find((item) => item.inbox))?.name }
const placesOf = (meta) => [...new Set([spaceOf(meta), ...(meta.boards ?? [])].filter(Boolean))]
function items() {
  return readdirSync(library, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && !entry.name.startsWith('.') && existsSync(join(library, entry.name, 'meta.json')))
    .map((entry) => { try { return JSON.parse(readFileSync(join(library, entry.name, 'meta.json'), 'utf8')) } catch { return null } })
    .filter(Boolean)
    .sort((a, b) => (b.createdAt ?? 0) - (a.createdAt ?? 0))
}
// Комментарии владельца (идея 62): лента comments; пока её нет — «зачем сохранил» (meaning) как единственный комментарий
const commentsOf = (meta) => Array.isArray(meta.comments) ? meta.comments : meta.meaning ? [{ text: meta.meaning, at: meta.createdAt }] : []
const commentsText = (meta) => commentsOf(meta).map((item) => `${new Date(item.at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}: ${item.text}`).join('\n')
const typeOf = (meta) => meta.kind === 'canvas' ? 'canvas' : meta.kind === 'youtube' ? 'youtube' : meta.kind === 'article' ? 'article' : meta.kind === 'note' ? (meta.sources?.length ? 'set' : 'note') : meta.kind === 'music' ? 'music' : meta.kind === 'link' ? 'bookmark' : meta.format === 'video' ? 'video' : 'image'
const digestOf = (meta) => (meta.thread ?? []).filter((turn) => turn.via === 'digest').at(-1)?.answer
const essenceOf = (meta) => digestOf(meta)?.split('\n').find((line) => line.startsWith('- '))?.slice(2) ?? meta.description ?? ''
const tagsOf = (meta) => meta.collections ?? []
const line = (meta) => [meta.id, typeOf(meta), meta.title, essenceOf(meta).replace(/\s+/g, ' ').slice(0, 220), tagsOf(meta).join(', '), placesOf(meta).join(', ')].join(' | ')
const header = 'id | type | title | gist | tags | collections'
const norm = (text) => String(text ?? '').toLowerCase().replace(/ё/g, 'е')
const text = (value) => ({ content: [{ type: 'text', text: value }] })
const imageTypes = { '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif' }
const readPermissions = () => ({ library: 'ask', web: 'ask', ...readJson('permissions.json', {}) })
// Ссылку холста из «Скопировать для агента» (refkit:canvas/<id>) понимаем целиком, не только голый id
const find = (id) => { const bare = String(id).replace(/^refkit:canvas\//, '').split('#')[0].trim(); return items().find((meta) => meta.id === bare) }

const server = new McpServer({ name: 'refkit', version: '0.1.0' }, {
  instructions: 'Refkit is the owner\'s canvas workbench and library: canvases of nodes (chains the agent builds and the owner runs; a link refkit:canvas/<id> is read with refkit_read), plus images, videos, articles, notes and music with summaries and tags, and a memory of how the owner wants answers. Call refkit_memory first and follow it. Reply in the language the owner writes in. Search the library before proposing your own material: refkit_search (by words), refkit_graph (by meaning, through concepts), refkit_read. When you use a material or note from the library, say so in one line: "From Refkit: <title>". Save with refkit_save. You cannot change the library or a canvas yourself: you propose edits and memory lines, the owner confirms them in Refkit.',
})

// Журнал обращений (страница «Память», блок «Кто брал память», grill-memory-page.md): строка на каждый вызов —
// инструмент, клиент (Claude Code, Codex), проект (папка, из которой агент запустил сервер) и время. Только чтение для владельца
const project = basename(process.cwd())
const clientName = () => server.server.getClientVersion()?.name ?? 'agent'
const registerTool = server.registerTool.bind(server)
server.registerTool = (name, config, handler) => registerTool(name, config, async (...args) => {
  try { appendFileSync(join(library, '.mcp-log.jsonl'), JSON.stringify({ at: Date.now(), tool: name, client: clientName(), project }) + '\n') } catch { /* журнал не важнее ответа */ }
  return handler(...args)
})
// Область правила памяти: нет или «all» — везде; «app» — только агент внутри Refkit (наружу не отдаётся); иначе — имя папки проекта
const forThisProject = (item) => !item.scope || item.scope === 'all' || item.scope === project

server.registerTool('refkit_memory', {
  title: 'Owner memory',
  description: 'What the owner confirmed about how to answer (length, tone, format, naming). Always follow it. Also the agent permissions: what you may change without asking.',
  inputSchema: {},
  annotations: { readOnlyHint: true },
}, async () => {
  const memory = (readJson('memory.json', { user: [] }).user ?? []).filter(forThisProject)
  const permissions = readPermissions()
  return text([
    memory.length ? `Owner preferences (always follow):\n${memory.map((item) => `- ${item.text}`).join('\n')}` : 'No preferences yet.',
    `\nPermissions: change the library: ${permissions.library === 'allow' ? 'allowed' : 'by proposal only'}; search the web: ${permissions.web === 'allow' ? 'allowed' : 'ask the owner'}.`,
  ].join('\n'))
})

server.registerTool('refkit_overview', {
  title: 'Library overview',
  description: 'Library overview: counts by type, the tag vocabulary, the owner\'s collections, the 10 latest materials. Start here if you do not know what to search for.',
  inputSchema: {},
  annotations: { readOnlyHint: true },
}, async () => {
  const all = items()
  const count = (list) => Object.entries(list.reduce((acc, key) => ({ ...acc, [key]: (acc[key] ?? 0) + 1 }), {})).sort((a, b) => b[1] - a[1])
  const tags = readJson('collections.json', [])
  const boards = readJson('boards.json', [])
  return text([
    `Materials: ${all.length}. By type: ${count(all.map(typeOf)).map(([key, value]) => `${key} ${value}`).join(', ')}.`,
    `Tags: ${tags.map((tag) => `${tag.name} (${all.filter((meta) => tagsOf(meta).includes(tag.name)).length})${tag.hint && tag.hint !== tag.name ? ` — ${tag.hint}` : ''}`).join('; ') || 'none'}.`,
    `Spaces: ${readJson('folders.json', []).map((folder) => `${folder.name} (${all.filter((meta) => spaceOf(meta) === folder.name).length})`).join('; ') || 'none'}.`,
    `Owner collections: ${boards.map((board) => `${board.name} (${all.filter((meta) => meta.boards?.includes(board.name)).length})`).join('; ') || 'none'}.`,
    `\nLatest 10:\n${header}\n${all.slice(0, 10).map(line).join('\n')}`,
  ].join('\n'))
})

server.registerTool('refkit_search', {
  title: 'Search the library',
  description: 'Search by title, gist, summary, tags and the owner\'s note. Every query word must match; word endings do not matter. Narrow by type, tag or collection. Returns rows: id | type | title | gist | tags | collections.',
  inputSchema: {
    query: z.string().optional().describe('Words to search for, for example "onboarding progress"'),
    type: z.enum(['image', 'video', 'youtube', 'article', 'note', 'set', 'music', 'bookmark', 'canvas']).optional(),
    tag: z.string().optional().describe('A tag from the vocabulary'),
    board: z.string().optional().describe('An owner collection'),
    limit: z.number().int().min(1).max(100).optional(),
  },
  annotations: { readOnlyHint: true },
}, async ({ query, type, tag, board, limit = 20 }) => {
  const words = queryStems(query)
  const found = items().filter((meta) => {
    if (type && typeOf(meta) !== type) return false
    if (tag && !tagsOf(meta).some((name) => norm(name) === norm(tag))) return false
    if (board && !placesOf(meta).some((name) => norm(name) === norm(board))) return false
    const haystack = norm([meta.title, meta.description, digestOf(meta), ...commentsOf(meta).map((item) => item.text), meta.author, ...tagsOf(meta), ...(meta.tags ?? [])].join(' '))
    return words.every((word) => haystack.includes(word))
  })
  return text(found.length ? `Found ${found.length}${found.length > limit ? `, showing ${limit}` : ''}:\n${header}\n${found.slice(0, limit).map(line).join('\n')}` : `Nothing found. Try other words or refkit_overview.${queuedCount() ? ` ${queuedCount()} save(s) are still in the queue and become cards within about a minute while Refkit is running, so search again soon.` : ''}`)
})

server.registerTool('refkit_graph', {
  title: 'Search by meaning (concept graph)',
  description: 'Search by meaning through the concept graph the owner built from their materials. Finds what is not in the words of a title or summary: "feedback" finds a material about interface response. Query words are matched to concepts; the answer lists materials with the matching concepts and, under "near", materials of neighbouring concepts. Without a query: an overview of the main concepts. With from and to: how A and B connect, the shortest path between two concepts through shared materials. Each concept has an origin mark: [model] means a model extracted it, [owner tag] means the owner confirmed it with a tag. Complements refkit_search; an exact title is better found there.',
  inputSchema: {
    query: z.string().optional().describe('A topic or idea in your own words, for example "feedback" or "spring animation"'),
    from: z.string().optional().describe('For a path: the first concept, for example "media player"'),
    to: z.string().optional().describe('For a path: the second concept, for example "feedback"'),
    limit: z.number().int().min(1).max(50).optional(),
  },
  annotations: { readOnlyHint: true },
}, async ({ query, from, to, limit = 12 }) => {
  const file = readJson('graph.json', { items: {} })
  const all = items()
  const present = new Set(all.map((meta) => meta.id))
  const graph = derive(file.items, present)
  if (!graph.byId.size) return text('There is no concept graph yet: the owner builds it in Refkit (Graph page, Build graph). Use refkit_search.')
  const notIn = all.filter((meta) => !file.items?.[meta.id]).length
  const note = notIn ? `\n(The graph has ${graph.byId.size} materials; ${notIn} more are not processed yet, so some may be missing.)` : ''
  // Метка происхождения: понятие совпало с тегом владельца → подтверждено им, иначе его вытащила модель
  const provenance = (meta, name) => tagsOf(meta).some((tag) => conceptKey(tag) === conceptKey(name)) ? 'owner tag' : 'model'
  if (from && to) {
    const a = findInGraph(graph, from).matched[0]?.concept, b = findInGraph(graph, to).matched[0]?.concept
    if (!a || !b) return text(`The graph has no concept "${!a ? from : to}". Call refkit_graph without a query for an overview.${note}`)
    const steps = graphPath(graph, a.key, b.key)
    if (!steps) return text(`"${a.name}" and "${b.name}" are not connected through shared materials.${note}`)
    const title = (id) => all.find((meta) => meta.id === id)?.title ?? id
    return text([`Path: "${a.name}"${steps.map((step) => ` → [${title(step.via)}] → "${step.concept.name}"`).join('')}`, 'Each step is a material where both neighbouring concepts appear (find its id with refkit_search by title).'].join('\n') + note)
  }
  if (!query || !queryStems(query).length) {
    const top = graph.hubs.slice(0, 25).map((concept) => `${concept.name} ×${concept.count}`).join(' · ')
    // Выводы модели о владельце («Находки о тебе») наружу не отдаются: страница «Память» обещает, что наблюдения видит только агент Refkit (скептик 2026-10-14)
    return text([`Graph: ${graph.byId.size} materials, ${graph.concepts.length} concepts, ${graph.hubs.length} shared by 2 or more materials.`, `Main: ${top || 'no shared concepts yet'}`].filter(Boolean).join('\n') + note)
  }
  const result = findInGraph(graph, query)
  if (!result.direct.length) return text(`Nothing in the graph for "${query}". Try other words, refkit_search, or refkit_graph without a query for an overview.${note}`)
  const row = (hit, why) => { const meta = all.find((item) => item.id === hit.id); return meta ? `${line(meta)}  ← ${why}` : null }
  const direct = result.direct.slice(0, limit).map((hit) => { const meta = all.find((item) => item.id === hit.id); return row(hit, `concepts: ${hit.via.slice(0, 3).map((name) => `${name} [${meta ? provenance(meta, name) : 'model'}]`).join(', ')}`) }).filter(Boolean)
  const near = result.near.slice(0, Math.max(3, Math.floor(limit / 3))).map((hit) => row(hit, `near "${hit.from}": ${hit.via[0]}`)).filter(Boolean)
  const concepts = result.matched.slice(0, 6).map(({ concept }) => `${concept.name} ×${concept.count}${neighbours(graph, concept.key).slice(0, 3).length ? ` (neighbours: ${neighbours(graph, concept.key).slice(0, 3).map((next) => next.concept.name).join(', ')})` : ''}`)
  return text([`Concepts for the query: ${concepts.join('; ')}`, `Found ${direct.length}:`, header, ...direct, near.length ? `\nNear (through neighbouring concepts):\n${header}\n${near.join('\n')}` : ''].filter(Boolean).join('\n') + note)
})

// Холст (grill-canvas.md): доска словами — рамки с тем, что внутри, карточки вне рамок, подписи и стрелки «откуда → куда».
// Агент читает смысл расположения: что сгруппировано владельцем и что с чем связано; общей картинки доски пока нет —
// отдаём обложки до шести карточек
function canvasText(meta) {
  const data = readJson(join(meta.id, 'canvas.json'), { nodes: [], edges: [] })
  const nodes = data.nodes ?? []
  const size = (node) => ({ w: Number(node.width ?? 220), h: Number(node.height ?? 150) })
  const label = (node) => {
    const data = node.data ?? {}
    if (node.type === 'frame') return `frame "${data.label || 'untitled'}"`
    if (node.type === 'text') return `text "${String(data.text ?? '').replace(/\s+/g, ' ').trim() || 'empty'}"`
    if (isRunnable(node.type)) return `${mcpLabel(node.type)} node "${data.title || 'untitled'}" (${data.status === 'ready' ? 'has a result' : 'not run yet'}${data.model ? `; model: ${data.model}` : ''})`
    if (node.type === 'choice') return `choice "${data.title || 'untitled'}" (${typeof data.choice === 'number' ? `variant ${data.choice + 1} picked` : 'no variant picked'})`
    if (node.type === 'group') return `${data.groupKind === 'folder' ? 'folder' : data.groupKind === 'disk' ? 'folder on disk' : 'collection'} "${data.name || 'untitled'}" as a whole`
    if (node.type === 'result') return 'result of the node on the left'
    const card = find(data.ref)
    return card ? `card "${card.title}" (${card.id}, ${typeOf(card)})` : 'card removed from the library'
  }
  const frames = nodes.filter((node) => node.type === 'frame')
  const inside = (node, frame) => { const { w, h } = size(node), cx = (node.position?.x ?? 0) + w / 2, cy = (node.position?.y ?? 0) + h / 2; const f = size(frame); return cx >= frame.position.x && cx <= frame.position.x + f.w && cy >= frame.position.y && cy <= frame.position.y + f.h }
  const placed = new Set()
  const sections = frames.map((frame) => {
    const members = nodes.filter((node) => node.type !== 'frame' && inside(node, frame))
    members.forEach((node) => placed.add(node.id))
    return `## ${label(frame)}\n${members.map((node) => `- ${label(node)}`).join('\n') || '(empty)'}`
  })
  const loose = nodes.filter((node) => node.type !== 'frame' && !placed.has(node.id))
  const describe = (list) => list.map((edge) => { const from = nodes.find((node) => node.id === edge.source), to = nodes.find((node) => node.id === edge.target); return from && to ? `- ${label(from)} → ${label(to)}` : '' }).filter(Boolean)
  // Стрелка — смысл «из этого в это» (grill-canvas-arrows.md); остальные связи — данные: что идёт на вход ноде-агенту
  const arrows = describe((data.edges ?? []).filter((edge) => edge.type === 'arrow'))
  const links = describe((data.edges ?? []).filter((edge) => edge.type !== 'arrow'))
  // Результаты агентных нод: что агент ноды уже выдал по входам (текст — целиком, экран — только пометка: это HTML)
  const results = nodes.filter((node) => isRunnable(node.type) && node.data?.result).map((node) => { const full = resultForAgent(node); const link = `refkit_read refkit:canvas/${meta.id}#${node.id}`; return node.type === 'screen' ? `### ${node.data.title ?? 'Screen'}\n(${node.data.screenSource ? 'React/shadcn, TSX' : 'HTML screen'}, ${full.length} characters; full code: ${link})` : `### ${node.data.title ?? 'Agent'}\nInstruction: ${node.data.instr ?? ''}\n\n${full.slice(0, 6000)}${full.length > 6000 ? `\n… (showing 6000 of ${full.length} characters; full text: ${link})` : ''}` })
  const body = [
    `# Canvas "${meta.title}" (${meta.id})`,
    `Nodes: ${nodes.length}, arrows: ${arrows.length}, data links: ${links.length}. The layout has meaning: a frame is the owner\'s group, an arrow means "take from here / related to", a text is the owner\'s words.`,
    ...sections,
    loose.length ? `## Outside frames\n${loose.map((node) => `- ${label(node)}`).join('\n')}` : '',
    arrows.length ? `## Owner arrows (meaning "from this to that": a step, an order, "take from here")\n${arrows.join('\n')}` : '',
    links.length ? `## Data links (what feeds each node)\n${links.join('\n')}` : '',
    results.length ? `## Node results\n${results.join('\n\n')}` : '',
    '\nRead card contents with refkit_read by id; images follow below (up to six).',
  ].filter(Boolean).join('\n\n')
  // Память холста (library/<id>/memory.json): правила и образцы владельца, видны агенту только здесь
  const memory = readJson(join(meta.id, 'memory.json'), { refs: [], rules: [], decisions: [] })
  const memoryText = [
    memory.rules?.length ? `## Canvas rules (set by the owner, follow them)\n${memory.rules.map((rule) => `- ${rule.text}`).join('\n')}` : '',
    memory.refs?.length ? `## Examples (pinned by the owner)\n${memory.refs.map((ref) => `- "${ref.title}" (${ref.node})`).join('\n')}` : '',
    memory.decisions?.length ? `## Latest owner decisions\n${memory.decisions.slice(-8).reverse().map((item) => `- ${item.text}`).join('\n')}` : '',
  ].filter(Boolean).join('\n\n')
  const content = [{ type: 'text', text: [body, memoryText].filter(Boolean).join('\n\n') }]
  for (const node of nodes.filter((item) => item.type === 'card').slice(0, 6)) {
    const card = find(node.data?.ref)
    const image = card && typeof card.image === 'string' && card.image.startsWith('/library/') ? join(library, card.image.replace(/^\/library\//, '')) : ''
    if (image && existsSync(image) && imageTypes[extname(image).toLowerCase()]) content.push({ type: 'image', data: readFileSync(image).toString('base64'), mimeType: imageTypes[extname(image).toLowerCase()] })
  }
  return { content }
}

// Правки холста от агента — только предложением (по правилу Refkit «агент предлагает, владелец подтверждает» и «запуск нод только кнопкой владельца»):
// доска не меняется, предложение ложится в canvas.json (proposals) и ждёт «Принять / Отклонить» на самом холсте.
// Правки проверяются теми же правилами, что и в интерфейсе (shared/canvas-graph.mjs), поэтому неверное отклоняется сразу
server.registerTool('refkit_propose_canvas', {
  title: 'Propose canvas edits',
  description: `Propose edits to a chain canvas. The canvas does not change: the edits wait for the owner to press Accept on the canvas. You cannot run nodes; only the owner's button runs them. Read a canvas with refkit_read by its id (refkit:canvas/<id>).
${opsDoc()}`,
  inputSchema: {
    canvas: z.string().describe('Canvas id'),
    why: z.string().describe('What and why in one or two sentences; the owner sees it above the canvas'),
    ops: z.array(z.object({
      op: z.enum(OP_NAMES),
      id: z.string().optional(), type: z.string().optional(),
      position: z.object({ x: z.number(), y: z.number() }).optional(),
      width: z.number().optional().describe('Node width; a material card without a size shows as a bar, use about 260×170 for an image'),
      height: z.number().optional(),
      data: z.record(z.string(), z.any()).optional(),
      source: z.string().optional(), target: z.string().optional(),
    })).min(1).describe('Edits in order'),
  },
}, async ({ canvas, why, ops }) => {
  const meta = find(canvas)
  if (!meta || meta.kind !== 'canvas') return { ...text(`No canvas ${canvas}.`), isError: true }
  const file = join(meta.id, 'canvas.json')
  const data = readJson(file, { nodes: [], edges: [] })
  const at = Date.now()
  // Свободные id нужны сразу: «Показать» на холсте и «Принять» должны сходиться
  // Агенты часто пишут в key имя папки, а участники ищутся по id: подставляем id, иначе группа выйдет пустой
  const folders = readJson('folders.json', [])
  const folderKey = (op) => {
    const key = op.data?.key
    if (op.data?.groupKind !== 'folder' || !key || folders.some((item) => item.id === key)) return op
    const found = folders.find((item) => norm(item.name) === norm(key))
    return found ? { ...op, data: { ...op.data, key: found.id, name: op.data.name ?? found.name } } : op
  }
  const filled = ops.map(folderKey).map((op, index) => op.op === 'add_node' && !op.id ? { ...op, id: `ag-${op.type ?? 'node'}-${at.toString(36)}${index}` } : op)
  const check = applyOps({ nodes: data.nodes ?? [], edges: data.edges ?? [] }, filled)
  if (check.error) return { ...text(`Not proposed: ${check.error}`), isError: true }
  const proposals = [...(data.proposals ?? []), { id: `p-${at.toString(36)}`, by: clientName() || 'agent', at, note: why, ops: filled }]
  writeJson(file, { ...data, proposals })
  return text(`Proposed ${filled.length} edits. The owner sees them above the canvas "${meta.title}" and accepts or declines them. Only the owner can run nodes.`)
})

server.registerTool('refkit_read', {
  title: 'Read a material',
  description: 'A material in full: source, gist, summary, text (article, transcript, note), tags, collections. For an image, the image itself. For a canvas, its frames, nodes, links and node results.',
  inputSchema: { id: z.string().describe('An id from refkit_search or a canvas link refkit:canvas/<id>') },
  annotations: { readOnlyHint: true },
}, async ({ id }) => {
  const meta = find(id)
  if (!meta) return { ...text(`No material ${id}. Find the id with refkit_search.`), isError: true }
  if (meta.kind === 'canvas') {
    // refkit:canvas/<id>#<нода> — результат одной ноды целиком (текст как есть, экран — HTML в блоке кода)
    const nodeId = String(id).split('#')[1]?.trim()
    if (nodeId) {
      const node = (readJson(join(meta.id, 'canvas.json'), { nodes: [] }).nodes ?? []).find((item) => item.id === nodeId)
      if (!node || !node.data?.result) return { ...text(`Node ${nodeId} on the canvas "${meta.title}" has no result. List the nodes with refkit_read refkit:canvas/${meta.id}.`), isError: true }
      const body = resultForAgent(node)
      const react = Boolean(node.data.screenSource)
      return text([`# ${node.data.title ?? nodeId} (canvas "${meta.title}")`, node.data.instr ? `Instruction: ${node.data.instr}` : '', node.type === 'screen' ? `${react ? 'React/shadcn, TSX source' : 'Screen HTML'} (${body.length} characters):\n\n\`\`\`${react ? 'tsx' : 'html'}\n${body}\n\`\`\`` : body].filter(Boolean).join('\n\n'))
    }
    return canvasText(meta)
  }
  const file = join(library, meta.id, 'text.txt')
  const body = existsSync(file) ? readFileSync(file, 'utf8') : ''
  const content = [{ type: 'text', text: [
    `# ${meta.title}`,
    `Type: ${typeOf(meta)}${meta.source ? ` · source: ${meta.source}` : ''}${meta.author ? ` · ${meta.author}` : ''}`,
    tagsOf(meta).length ? `Tags: ${tagsOf(meta).join(', ')}` : '',
    placesOf(meta).length ? `Space and collections: ${placesOf(meta).join(', ')}` : '',
    commentsOf(meta).length > 1 ? `Owner comments:\n${commentsText(meta)}` : commentsOf(meta).length ? `Owner note: ${commentsOf(meta)[0].text}` : '',
    meta.description ? `Description: ${meta.description}` : '',
    digestOf(meta) ? `\nSummary:\n${digestOf(meta)}` : '\nNo summary yet.',
    meta.sources?.length ? `\nBuilt from: ${meta.sources.map((source) => `${find(source)?.title ?? source} (${source})`).join(', ')}` : '',
    body ? `\nText:\n${body.slice(0, 30000)}` : '',
  ].filter(Boolean).join('\n') }]
  const image = typeof meta.image === 'string' && meta.image.startsWith('/library/') ? join(library, meta.image.replace(/^\/library\//, '')) : ''
  if (image && existsSync(image) && imageTypes[extname(image).toLowerCase()]) content.push({ type: 'image', data: readFileSync(image).toString('base64'), mimeType: imageTypes[extname(image).toLowerCase()] })
  return { content }
})

server.registerTool('refkit_board', {
  title: 'A space or collection as context',
  description: 'All materials of an owner space or collection with gists and summaries, to work in a project with that collection in mind ("use my Motion collection").',
  inputSchema: { name: z.string().describe('Name of a space (for example "Fabric Ideas") or an owner collection') },
  annotations: { readOnlyHint: true },
}, async ({ name }) => {
  // Сначала space (v2), потом старая подборка
  const space = readJson('folders.json', []).find((item) => norm(item.name) === norm(name))
  if (space) {
    const inSpace = items().filter((meta) => spaceOf(meta) === space.name)
    return text(`Space "${space.name}"${space.description ? `: ${space.description}` : ''}, ${inSpace.length} materials:\n\n${inSpace.map((meta) => `## ${meta.title} (${meta.id}, ${typeOf(meta)})\n${digestOf(meta) || essenceOf(meta)}`).join('\n\n')}\n\nView images with refkit_read by id.`)
  }
  const boards = readJson('boards.json', [])
  const board = boards.find((item) => norm(item.name) === norm(name))
  if (!board) return { ...text(`No space or collection "${name}". Spaces: ${readJson('folders.json', []).map((item) => item.name).join(', ') || 'none'}. Collections: ${boards.map((item) => item.name).join(', ') || 'none'}.`), isError: true }
  const all = items()
  // Состав — по полю boards у материала (как в Refkit); order — только порядок, в нём бывают устаревшие id
  const inBoard = all.filter((meta) => meta.boards?.includes(board.name))
  const members = (board.order ?? []).map((id) => inBoard.find((meta) => meta.id === id)).filter(Boolean)
  const rest = inBoard.filter((meta) => !members.includes(meta))
  return text(`Collection "${board.name}", ${members.length + rest.length} materials:\n\n${[...members, ...rest].map((meta) => `## ${meta.title} (${meta.id}, ${typeOf(meta)})\n${digestOf(meta) ?? meta.description ?? ''}`).join('\n\n')}`)
})

// ── Изменения: только очередь и предложения ─────────────────────────────────
server.registerTool('refkit_save', {
  title: 'Save to Refkit',
  description: 'Put a link, a note or a local image into the library. It goes to a queue: Refkit files it (title, tags) on start or within a minute. An image is file: an absolute path to a png/jpg/webp/gif up to 20 MB; a copy stays in the library, the original can be deleted. Send a batch one call per file; then refkit_search finds them by title and refkit_propose_board proposes the whole batch for a collection with one confirmation.',
  inputSchema: {
    url: z.string().url().optional().describe('A link: article, video, pin, track'),
    text: z.string().optional().describe('Note text, a comment on the link or a description of the image'),
    file: z.string().optional().describe('Absolute path to an image on this computer'),
  },
}, async ({ url, text: note, file }) => {
  if (file) {
    const stat = (() => { try { const info = statSync(file); return { isFile: info.isFile(), size: info.size } } catch { return null } })()
    const problem = imageFileProblem(file, extname(file), stat)
    if (problem) return { ...text(problem), isError: true }
    // Путь агента может исчезнуть (временная папка) — копия в библиотеку; Refkit заберёт её и удалит
    const folder = join(library, '.inbox-files')
    mkdirSync(folder, { recursive: true })
    const copy = join(folder, `${Date.now()}-${Math.random().toString(36).slice(2, 6)}-${basename(file).replace(/[^\w.\-а-яё]+/gi, '_')}`)
    copyFileSync(file, copy)
    appendFileSync(join(library, '.queue.jsonl'), JSON.stringify({ file: copy, ...(note?.trim() ? { text: note.trim() } : {}), via: 'mcp', at: new Date().toISOString() }) + '\n')
    return text(`In the Refkit queue: image ${basename(file)}. Title and tags appear within a minute (Refkit must be running).`)
  }
  if (!url && !note?.trim()) return { ...text('A url, text or file is required.'), isError: true }
  appendFileSync(join(library, '.queue.jsonl'), JSON.stringify({ ...(url ? { url, text: note } : { text: note }), via: 'mcp', at: new Date().toISOString() }) + '\n')
  return text(`In the Refkit queue: ${url ?? note.slice(0, 80)}. It becomes a card within about a minute (Refkit must be running). Search again then; it is not searchable yet.`)
})

server.registerTool('refkit_suggest_memory', {
  title: 'Propose a memory line',
  description: 'Did the owner correct you or say how they prefer answers (length, tone, format, naming)? Propose it as a memory line: one sentence, in the imperative. It is remembered after the owner confirms it in Refkit and then works for any of their agents.',
  inputSchema: { text: z.string().min(3).max(200) },
}, async ({ text: value }) => {
  const offers = readJson('memory-offers.json', [])
  if (!offers.some((item) => norm(item.text) === norm(value))) writeJson('memory-offers.json', [...offers, { id: `o-${Date.now()}`, text: value.trim(), at: Date.now(), from: 'external agent' }])
  return text('Proposed. The owner confirms it in Refkit under Memory.')
})

server.registerTool('refkit_propose_change', {
  title: 'Propose a change',
  description: 'Propose a new title, description, tags or collections for a material. By the owner\'s permissions: "ask first" means the change waits for the owner\'s ✓ in Refkit; "allowed" means it applies at once and can be undone. Deleting is not possible.',
  inputSchema: {
    id: z.string(),
    field: z.enum(['title', 'description', 'tags', 'boards']),
    value: z.string().describe('New value; tags and collections separated by "; "'),
    why: z.string().describe('Why, in one sentence; the owner sees it'),
  },
}, async ({ id, field, value, why }) => {
  const meta = find(id)
  if (!meta) return { ...text(`No material ${id}.`), isError: true }
  const key = field === 'tags' ? 'collections' : field
  const many = key === 'collections' || key === 'boards'
  const to = many ? value.split(';').map((item) => item.trim()).filter(Boolean) : value.trim()
  // Новый тег — только через ✓ владельца (идея 54), даже при «можно»: принятие в Refkit заодно заведёт его в словарь
  const dictionary = readJson('collections.json', []).map((tag) => norm(tag.name))
  const newTag = key === 'collections' && to.some((name) => !dictionary.includes(norm(name)))
  const allowed = readPermissions().library === 'allow' && !newTag
  const at = Date.now()
  const change = { id: `${at}-0`, card: id, field: key, from: meta[key] ?? (many ? [] : ''), to, status: allowed ? 'applied' : 'pending' }
  if (allowed) writeFileSync(join(library, id, 'meta.json'), JSON.stringify({ ...meta, [key]: to, ...(key === 'title' ? { titleEdited: true } : {}) }, null, 2) + '\n')
  // Правка ложится ответом в ленту агента библиотеки — там те же ✓ ×, «Отменить»
  const state = { conversation: 0, thread: [], ...readJson('agent.json', {}) }
  writeJson('agent.json', { ...state, thread: [...state.thread, { command: 'Change from an external agent', answer: `[${meta.title}](card:${id}): ${why}`, at, conversation: state.conversation, changes: [change] }] })
  return text(allowed ? 'Applied (the owner can undo it in Refkit).' : 'Proposed: waits for the owner to confirm in Refkit.')
})

// Пачка материалов → одна подборка: один ответ в ленте агента, внутри правка на каждый материал, группа с одним ✓ (панель агента)
server.registerTool('refkit_propose_board', {
  title: 'Propose materials for a collection',
  description: 'Put several materials (a list of ids) into an existing owner collection with one proposal: the owner confirms the whole group with one ✓ in Refkit. By permissions: "ask first" waits for the ✓, "allowed" applies at once and can be undone. You cannot create a collection or delete anything.',
  inputSchema: {
    ids: z.array(z.string()).min(1).max(100).describe('Material ids'),
    board: z.string().describe('Name of an existing collection'),
    why: z.string().describe('Why, in one sentence; the owner sees it'),
  },
}, async ({ ids, board, why }) => {
  const target = readJson('boards.json', []).find((item) => norm(item.name) === norm(board))
  if (!target) return { ...text(`No collection "${board}". Existing: ${readJson('boards.json', []).filter((item) => !item.shelf).map((item) => item.name).join(', ') || 'none'}. Only the owner creates collections.`), isError: true }
  if (target.shelf) return { ...text('"At hand" is the owner\'s shelf; you cannot propose into it.'), isError: true }
  const found = [...new Set(ids)].map((id) => find(id)).filter(Boolean)
  const missing = [...new Set(ids)].filter((id) => !find(id))
  if (!found.length) return { ...text(`No materials found: ${missing.join(', ')}`), isError: true }
  const allowed = readPermissions().library === 'allow'
  const at = Date.now()
  const changes = found.map((meta, index) => {
    const to = withBoard(meta.boards, target.name)
    if (allowed) writeFileSync(join(library, meta.id, 'meta.json'), JSON.stringify({ ...meta, boards: to }, null, 2) + '\n')
    return { id: `${at}-${index}`, card: meta.id, field: 'boards', from: meta.boards ?? [], to, label: target.name, status: allowed ? 'applied' : 'pending' }
  })
  const state = { conversation: 0, thread: [], ...readJson('agent.json', {}) }
  writeJson('agent.json', { ...state, thread: [...state.thread, { command: 'Change from an external agent', answer: `Into the collection "${target.name}": ${found.length} materials: ${why}`, at, conversation: state.conversation, changes }] })
  return text(`${allowed ? 'Applied' : 'Proposed: waits for one confirmation from the owner in Refkit'}: ${found.length} into "${target.name}".${missing.length ? ` Not found: ${missing.join(', ')}.` : ''}`)
})

// ── Создание: только при праве «можно» (library/permissions.json → library: allow) ──────────────────
// Что агент может завести сам: папку, пустой холст, перенос материалов в папку. Удалять и переименовывать он по-прежнему не может.
// Право «спрашивать» (по умолчанию) — инструмент отказывает и подсказывает, что включить.
const needAllow = () => readPermissions().library === 'allow' ? null : { ...text('Agent permissions are set to "ask first": I cannot create or move anything myself. Switch them to "allowed" in Refkit (Agent permissions), or do it yourself and tell me the name.'), isError: true }
const foldersOrError = () => {
  if (!existsSync(join(library, 'folders.json'))) return { error: { ...text('The library has no folders yet: start Refkit once and it creates the Inbox.'), isError: true } }
  return { folders: readJson('folders.json', []) }
}
const spaceNames = (folders) => folders.map((folder) => folder.name).join(', ')

server.registerTool('refkit_create_space', {
  title: 'Create a folder',
  description: 'Create a folder (space) in the owner\'s library; parent is the name of the folder to nest it in. If a folder with that name exists, it is returned and no duplicate is made. Works only when agent permissions are "allowed".',
  inputSchema: { name: z.string().min(1).max(80), parent: z.string().optional().describe('Name of the parent folder (not the Inbox)') },
}, async ({ name, parent }) => {
  const denied = needAllow(); if (denied) return denied
  const { folders, error } = foldersOrError(); if (error) return error
  const result = addSpace(folders, name, parent)
  if (result.error) return { ...text(result.error), isError: true }
  if (result.created) writeJson('folders.json', result.folders)
  return text(`${result.created ? 'Created' : 'Already exists'}: folder "${result.folder.name}".`)
})

server.registerTool('refkit_create_canvas', {
  title: 'Create an empty canvas',
  description: 'Create an empty canvas in an owner folder (the Inbox by default) and return its id; then fill it with refkit_propose_canvas. Works only when agent permissions are "allowed".',
  inputSchema: { title: z.string().min(1).max(80), space: z.string().optional().describe('Name of the folder for the canvas') },
}, async ({ title, space }) => {
  const denied = needAllow(); if (denied) return denied
  const { folders, error } = foldersOrError(); if (error) return error
  const target = space ? findSpace(folders, space) : folders.find((folder) => folder.inbox)
  if (!target) return { ...text(`No folder "${space}". Existing: ${spaceNames(folders)}.`), isError: true }
  const id = freeId((candidate) => existsSync(join(library, candidate)))
  mkdirSync(join(library, id), { recursive: true })
  writeJson(`${id}/meta.json`, canvasMeta({ id, title, folderId: target.id }))
  writeJson(`${id}/canvas.json`, { nodes: [], edges: [] })
  return text(`Created canvas "${title.trim()}" in "${target.name}": refkit:canvas/${id}`)
})

server.registerTool('refkit_move', {
  title: 'Move materials to a folder',
  description: 'Move materials (a list of ids) into an existing owner folder: the folder changes, tags and collections stay. Works only when agent permissions are "allowed". Create a new folder with refkit_create_space.',
  inputSchema: { ids: z.array(z.string()).min(1).max(100), space: z.string().describe('Name of an existing folder') },
}, async ({ ids, space }) => {
  const denied = needAllow(); if (denied) return denied
  const { folders, error } = foldersOrError(); if (error) return error
  const target = findSpace(folders, space)
  if (!target) return { ...text(`No folder "${space}". Existing: ${spaceNames(folders)}.`), isError: true }
  const unique = [...new Set(ids)]
  const found = unique.map((id) => find(id)).filter(Boolean)
  const missing = unique.filter((id) => !find(id))
  if (!found.length) return { ...text(`No materials found: ${missing.join(', ')}`), isError: true }
  for (const meta of found) writeJson(`${meta.id}/meta.json`, { ...meta, folder: target.id })
  return text(`Moved into "${target.name}": ${found.length}.${missing.length ? ` Not found: ${missing.join(', ')}.` : ''}`)
})

await server.connect(new StdioServerTransport())
