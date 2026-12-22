// Описание правок холста — единственное место: его читают MCP (refkit_propose_canvas) и встроенный агент панели (library-plugin.ts).
// Обычный ESM без зависимостей. Сами правки проверяет и применяет applyOps из canvas-graph.mjs.
import { typeIds } from './canvas-nodes.mjs'

export const OP_NAMES = ['add_node', 'update_node', 'delete_node', 'connect', 'disconnect']

/** Текст про устройство цепочки, типы нод и операции: кладётся в описание MCP-инструмента и в промпт агента панели. */
export const opsDoc = () => `A chain goes: material or text → action (agent/screen; the result stays inside the node) → next action → … ; "choice" is a human stop between actions. Node types: ${typeIds().join(', ')}. A group with groupKind 'disk' is a folder on disk: data {groupKind: 'disk', name, path (absolute), exclude (names, paths or patterns), off (switched-off files)}; file text is not put on the canvas, the server reads it in full when a node runs.
Operations: add_node {type, id?, position?, width?, height?, data?} · update_node {id, data?, position?, width?, height?} (data holds owner fields only: title, instr, model, text, ref…) · delete_node {id} · connect {source, target} · disconnect {source, target}. connect checks types and cycles: card/text/group/agent/screen/image/choice → agent|screen|image, agent|screen → choice. An image node draws one picture and accepts inputs: link it the description (text or agent) and the reference cards; references count for style only by default; set data.refModes {inputNodeId: 'hero'} (keeps that picture's character) or 'similar' (a new character of the same series: same proportions, eyes, line, texture, palette, but another robot) only when the owner asks for it in so many words, never on your own, and never for someone else's work.`

/** JSON-схема правок для модели (строгая: все поля обязательны, пустое значение = «не задано»; data — JSON-строкой). */
export const opsJsonSchema = {
  type: 'array',
  items: {
    type: 'object', additionalProperties: false,
    required: ['op', 'id', 'type', 'x', 'y', 'width', 'height', 'data', 'source', 'target'],
    properties: {
      op: { type: 'string', enum: OP_NAMES },
      id: { type: 'string' }, type: { type: 'string' },
      x: { type: ['number', 'null'] }, y: { type: ['number', 'null'] }, width: { type: ['number', 'null'] }, height: { type: ['number', 'null'] },
      data: { type: 'string' }, source: { type: 'string' }, target: { type: 'string' },
    },
  },
}

/** Ответ модели → правки в формате MCP: пустое отбрасывается, data разбирается из JSON-строки. */
export function opsFromModel(items) {
  const num = (value) => typeof value === 'number' && Number.isFinite(value) ? value : undefined
  return (Array.isArray(items) ? items : []).filter((item) => OP_NAMES.includes(item?.op)).map((item) => {
    const op = { op: item.op }
    if (item.id) op.id = String(item.id)
    if (item.type) op.type = String(item.type)
    if (num(item.x) !== undefined && num(item.y) !== undefined) op.position = { x: num(item.x), y: num(item.y) }
    if (num(item.width)) op.width = num(item.width)
    if (num(item.height)) op.height = num(item.height)
    if (item.data) { try { const data = JSON.parse(item.data); if (data && typeof data === 'object') op.data = data } catch { /* битый JSON — без data */ } }
    if (item.source) op.source = String(item.source)
    if (item.target) op.target = String(item.target)
    return op
  })
}
