// Песочница (VITE_SANDBOX=1, 2026-12-10): настоящий интерфейс Refkit без сервера, для демо на сайте.
// Данные демо-библиотеки читаются из sandbox/index.json рядом со страницей, каждый холст — своим файлом sandbox/<id>.json по первому открытию;
// правки живут в памяти вкладки и пропадают при перезагрузке. Собирает папку scripts/export-sandbox.mjs.
// Запуск ноды не зовёт модель: нода «работает» пару секунд и возвращает свой записанный результат.
// «Устарело» считается здесь же: нода запомнила, на каких входах и инструкции считалась; изменилось одно из них — stale, и дальше по цепочке.
import { derivedFields, isRunnable } from '../../shared/canvas-nodes.mjs'

type Data = Record<string, unknown>
type CNode = { id: string; type: string; data?: Data; [key: string]: unknown }
type CEdge = { id: string; source: string; target: string; [key: string]: unknown }
type Canvas = { nodes: CNode[]; edges: CEdge[]; [key: string]: unknown }
type Item = { id: string; kind?: string; folder?: string; collections?: string[]; [key: string]: unknown }

export const SANDBOX_NOTE = 'Demo: this needs your own agent. Install Refkit to run it for real.'
const STEP_MS = 1600

let store: Record<string, unknown> | undefined
let loading: Promise<Record<string, unknown>> | undefined
const ranSig = new Map<string, string>() // `${canvas}:${node}` → подпись входов на момент последнего запуска
const timers = new Map<string, number>()
const load = () => (loading ??= fetch('sandbox/index.json').then((response) => response.json()).then((data: Record<string, unknown>) => (store = data)))
const canvasFiles = new Map<string, Promise<void>>()
const loadCanvas = (id: string) => {
  if (!(store!['canvases'] as string[] | undefined)?.includes(id)) return Promise.resolve()
  if (!canvasFiles.has(id)) canvasFiles.set(id, fetch(`sandbox/${id}.json`).then((response) => response.json()).then((canvas: Canvas) => {
    if (!store![`/canvas/${id}`]) { store![`/canvas/${id}`] = canvas; remember(id, canvas) }
  }))
  return canvasFiles.get(id)!
}
const clone = <T,>(value: T): T => (value === undefined ? value : JSON.parse(JSON.stringify(value)))

// Подпись ноды: её инструкция и всё, что приходит на вход
function sig(canvas: Canvas, node: CNode): string {
  const d = node.data ?? {}
  const own = [d.instr, d.model, d.designSystem, d.choice, d.web].map((value) => JSON.stringify(value ?? null)).join('|')
  const inputs = canvas.edges.filter((edge) => edge.target === node.id).map((edge) => {
    const from = canvas.nodes.find((item) => item.id === edge.source)
    const fd = from?.data ?? {}
    if (!from) return ''
    if (isRunnable(from.type)) return `${from.id}:${fd.ranAt ?? ''}:${fd.activeAt ?? ''}`
    return `${from.id}:${JSON.stringify([fd.text, fd.ref, fd.key, fd.contains, fd.members, fd.choice])}`
  }).sort().join('|')
  return `${own}#${inputs}`
}
function remember(id: string, canvas: Canvas) { for (const node of canvas.nodes) if (isRunnable(node.type)) ranSig.set(`${id}:${node.id}`, sig(canvas, node)) }

// Отдача доски: stale по подписи и вниз по цепочке
function view(id: string): Canvas {
  const canvas = store![`/canvas/${id}`] as Canvas
  const stale = new Set<string>()
  for (const node of canvas.nodes) {
    if (!isRunnable(node.type) || node.data?.status !== 'ready') continue
    const known = ranSig.get(`${id}:${node.id}`)
    if (known !== undefined && known !== sig(canvas, node)) stale.add(node.id) // записанное «устарело» не берём: гость начинает с чистой цепочки
  }
  for (let pass = 0; pass < 8; pass++) {
    let changed = false
    for (const node of canvas.nodes) {
      if (!isRunnable(node.type) || node.data?.status !== 'ready' || stale.has(node.id)) continue
      if (canvas.edges.some((edge) => edge.target === node.id && stale.has(edge.source))) { stale.add(node.id); changed = true }
    }
    if (!changed) break
  }
  return { ...canvas, nodes: canvas.nodes.map((node) => isRunnable(node.type) ? { ...node, data: { ...node.data, stale: stale.has(node.id) } } : node) }
}

// Порядок запуска: ноды-шаги, у которых все входы-шаги уже стоят раньше
function order(canvas: Canvas, ids: Set<string>): string[] {
  const out: string[] = []
  const left = canvas.nodes.filter((node) => ids.has(node.id)).map((node) => node.id)
  while (left.length) {
    const at = left.findIndex((id) => canvas.edges.every((edge) => edge.target !== id || !ids.has(edge.source) || out.includes(edge.source)))
    out.push(...left.splice(at < 0 ? 0 : at, 1))
  }
  return out
}
function below(canvas: Canvas, start: string): Set<string> {
  const seen = new Set<string>([start])
  for (let changed = true; changed;) { changed = false; for (const edge of canvas.edges) if (seen.has(edge.source) && !seen.has(edge.target)) { seen.add(edge.target); changed = true } }
  return new Set([...seen].filter((id) => isRunnable(canvas.nodes.find((node) => node.id === id)?.type ?? '')))
}
function patchNode(id: string, nodeId: string, change: Data) {
  const canvas = store![`/canvas/${id}`] as Canvas
  store![`/canvas/${id}`] = { ...canvas, nodes: canvas.nodes.map((node) => node.id === nodeId ? { ...node, data: { ...node.data, ...change } } : node) }
}
function run(id: string, nodeId: string, mode: string) {
  const canvas = store![`/canvas/${id}`] as Canvas
  const runnable = canvas.nodes.filter((node) => isRunnable(node.type)).map((node) => node.id)
  const picked = mode === 'all' ? new Set(runnable) : mode === 'downstream' || mode === 'after' ? below(canvas, nodeId) : new Set([nodeId])
  if (mode === 'after') picked.delete(nodeId)
  const queue = order(canvas, picked)
  for (const step of queue) patchNode(id, step, { status: 'pending', error: undefined })
  const next = () => {
    const step = queue.shift()
    if (!step) return
    patchNode(id, step, { status: 'running', runStartedAt: Date.now() })
    timers.set(`${id}:${step}`, window.setTimeout(() => {
      timers.delete(`${id}:${step}`)
      const node = (store![`/canvas/${id}`] as Canvas).nodes.find((item) => item.id === step)
      const recorded = Boolean(node?.data?.result || node?.data?.imageFile)
      patchNode(id, step, { status: recorded ? 'ready' : 'error', error: recorded ? undefined : SANDBOX_NOTE, ranAt: Date.now(), runStartedAt: undefined, stale: false })
      const fresh = store![`/canvas/${id}`] as Canvas
      const done = fresh.nodes.find((item) => item.id === step)
      if (done) ranSig.set(`${id}:${step}`, sig(fresh, done))
      next()
    }, STEP_MS + Math.round(Math.random() * 600)))
  }
  next()
}
function stop(id: string, nodeId: string) {
  for (const [key, timer] of timers) if (key.startsWith(`${id}:`) && (nodeId === 'all' || key === `${id}:${nodeId}`)) { window.clearTimeout(timer); timers.delete(key) }
  const canvas = store![`/canvas/${id}`] as Canvas
  for (const node of canvas.nodes) if (['running', 'pending'].includes(String(node.data?.status)) && (nodeId === 'all' || node.id === nodeId)) patchNode(id, node.id, { status: node.data?.result ? 'ready' : 'idle', runStartedAt: undefined })
}

const items = () => store![''] as Item[]
function fail(): never { throw new Error(SANDBOX_NOTE) }

export async function callSandbox<T>(path: string, method: string, body?: unknown): Promise<T> {
  await load()
  const key = path.replace(/\?.*$/, '')
  const input = (body ?? {}) as Data
  const canvasMatch = key.match(/^\/canvas\/([^/]+)(?:\/([a-z-]+))?$/)
  if (canvasMatch) await loadCanvas(canvasMatch[1])
  if (canvasMatch && store![`/canvas/${canvasMatch[1]}`]) {
    const [, id, sub] = canvasMatch
    if (!sub && method === 'GET') return clone(view(id)) as T
    if (!sub && method === 'PUT') {
      // Клиент шлёт доску без серверных полей: возвращаем их из памяти, остальное берём у клиента
      const before = store![`/canvas/${id}`] as Canvas
      const sent = input as unknown as Canvas
      store![`/canvas/${id}`] = { ...before, ...sent, nodes: sent.nodes.map((node) => { const old = before.nodes.find((item) => item.id === node.id); if (!old) return node; const keep: Data = {}; for (const field of derivedFields(node.type)) if (old.data && field in old.data) keep[field] = old.data[field]; return { ...node, data: { ...node.data, ...keep } } }) }
      return clone(view(id)) as T
    }
    if (sub === 'run') { run(id, String(input.node ?? ''), String(input.mode ?? 'node')); return { ok: true } as T }
    if (sub === 'stop') { stop(id, String(input.node ?? 'all')); return { ok: true } as T }
    if (sub === 'thumb') return { ok: true } as T
    if (sub === 'memory') return clone((store![`/canvas/${id}/memory`] as T) ?? ({ refs: [], rules: [], decisions: [] } as T))
    if (sub === 'activate') { patchNode(id, String(input.node), { activeAt: input.index }); return { ok: true } as T }
    if (sub === 'result') { patchNode(id, String(input.node), { result: input.result, ranAt: Date.now() }); return { ok: true } as T }
    fail()
  }
  if (method === 'GET') {
    if (key in store!) return clone(store![key]) as T
    const card = key.match(/^\/([^/]+)$/)?.[1]
    if (card) { const found = items().find((item) => item.id === card); if (found) return clone(found) as T }
    // Чего нет в записи — пусто, чтобы экран не падал
    return (/^\/(memory|memory-offers|mcp-log|trash|collections|boards|actions|order)$/.test(key) ? [] : {}) as T
  }
  // Правки карточек, папок и подборок — в памяти вкладки
  const cardPath = key.match(/^\/(ref-[^/]+)$/)?.[1]
  if (cardPath && method === 'PUT') { store![''] = items().map((item) => item.id === cardPath ? { ...item, ...input } : item); return clone(items().find((item) => item.id === cardPath)) as T }
  if (cardPath && method === 'DELETE') { const gone = items().find((item) => item.id === cardPath); store![''] = items().filter((item) => item.id !== cardPath); store!['/trash'] = [...((store!['/trash'] as Item[]) ?? []), { ...gone, trashName: cardPath }]; return { ok: true, trashName: cardPath } as T }
  if (cardPath && method === 'POST' && /\/open$/.test(path)) return { ok: true } as T
  if (key.match(/^\/ref-[^/]+\/open$/)) return { ok: true } as T
  if (key === '/canvas' && method === 'POST') {
    const id = `ref-${Date.now()}`
    const meta = { id, kind: 'canvas', title: String(input.title ?? 'New canvas'), tags: [], addedAt: Date.now(), via: 'hand' }
    store![''] = [meta, ...items()]
    store![`/canvas/${id}`] = { nodes: [], edges: [] }
    return clone(meta) as T
  }
  if (key === '/folders' && method === 'POST' && typeof input.name === 'string') {
    const folders = (store!['/folders'] as { folders: Array<Data> }).folders
    const id = `f-${Date.now()}`
    store!['/folders'] = { folders: [...folders, { id, name: input.name, parent: input.parent ?? null }] }
    return { folders: (store!['/folders'] as { folders: unknown[] }).folders, id } as T
  }
  if (key === '/folders' && method === 'PUT' && typeof input.id === 'string') {
    const folders = (store!['/folders'] as { folders: Array<Data> }).folders.map((folder) => folder.id === input.id ? { ...folder, ...(typeof input.name === 'string' ? { name: input.name } : {}), ...(typeof input.description === 'string' ? { description: input.description } : {}) } : folder)
    store!['/folders'] = { folders }
    return { folders } as T
  }
  if (key === '/order' && method === 'PUT') { store!['/order'] = input.order; return clone(input.order) as T }
  fail()
}
