// Нода «Папка проекта» (2026-11-30, «мост» 2026-10-09: правда лежит в репо проекта, Refkit хранит только путь).
// Сканер читает текстовые файлы папки: пропускает служебные папки, бинарники и файлы больше FILE_LIMIT, общий объём ограничен TOTAL_LIMIT.
// Обычный ESM на node:fs, чтобы им пользовались серверный плагин, MCP и тесты. Текст в доску не попадает: нода хранит путь, исключения и выключенные файлы.
import { readdirSync, readFileSync, statSync, lstatSync } from 'node:fs'
import { extname, isAbsolute, join, relative, resolve, sep } from 'node:path'

export const FILE_LIMIT = 256 * 1024 // байт: STATUS.md проекта с русским текстом весит ~205 КБ
export const TOTAL_LIMIT = 400_000 // байт всего (≈200 тыс. знаков русского текста, ~100 тыс. токенов)
export const FILES_LIMIT = 3000
export const TEXT_EXT = new Set(['.md', '.mdx', '.txt', '.json', '.yml', '.yaml', '.toml', '.csv', '.tsv', '.rst'])
export const SKIP_DIRS = new Set(['node_modules', 'dist', 'build', 'coverage', '__pycache__', 'venv', 'target', 'out'])

/** Исключение: «name» — любой сегмент пути с таким именем; «a/b» — префикс пути; «*» — шаблон (по имени файла или по всему пути, если есть «/»). */
export function isExcluded(rel, exclude = []) {
  const segments = rel.split('/')
  return exclude.some((raw) => {
    const rule = String(raw).trim().replace(/^\.?\//, '').replace(/\/+$/, '')
    if (!rule) return false
    if (rule.includes('*')) {
      const re = new RegExp('^' + rule.split('*').map((part) => part.replace(/[.+?^${}()|[\]\\]/g, '\\$&')).join('.*') + '$')
      return rule.includes('/') ? re.test(rel) : re.test(segments[segments.length - 1]) || segments.some((segment) => re.test(segment))
    }
    if (rule.includes('/')) return rel === rule || rel.startsWith(rule + '/')
    return segments.includes(rule)
  })
}

/** → { root, files: [{ path, size, off }], skipped: { large, excluded }, total, error? }. total — сумма размеров включённых файлов. */
export function scanProject(rootPath, { exclude = [], off = [] } = {}) {
  const root = resolve(String(rootPath ?? ''))
  if (!rootPath || !isAbsolute(String(rootPath))) return { root, files: [], skipped: { large: [], excluded: 0 }, total: 0, error: { code: 'bad-path' } }
  let info
  try { info = statSync(root) } catch { return { root, files: [], skipped: { large: [], excluded: 0 }, total: 0, error: { code: 'missing' } } }
  if (!info.isDirectory()) return { root, files: [], skipped: { large: [], excluded: 0 }, total: 0, error: { code: 'not-a-folder' } }
  const files = []
  const skipped = { large: [], excluded: 0 }
  const offSet = new Set(off)
  const walk = (dir) => {
    let entries
    try { entries = readdirSync(dir, { withFileTypes: true }) } catch { return }
    entries.sort((a, b) => a.name.localeCompare(b.name))
    for (const entry of entries) {
      if (files.length >= FILES_LIMIT) return
      if (entry.isSymbolicLink()) continue
      const full = join(dir, entry.name)
      const rel = relative(root, full).split(sep).join('/')
      if (entry.isDirectory()) {
        if (entry.name.startsWith('.') || SKIP_DIRS.has(entry.name)) continue
        if (isExcluded(rel, exclude)) { skipped.excluded += 1; continue }
        walk(full)
      } else if (entry.isFile()) {
        if (entry.name.startsWith('.') || !TEXT_EXT.has(extname(entry.name).toLowerCase())) continue
        if (isExcluded(rel, exclude)) { skipped.excluded += 1; continue }
        let size = 0
        try { size = lstatSync(full).size } catch { continue }
        if (size > FILE_LIMIT) { skipped.large.push({ path: rel, size }); continue }
        files.push({ path: rel, size, off: offSet.has(rel) })
      }
    }
  }
  walk(root)
  const total = files.filter((file) => !file.off).reduce((sum, file) => sum + file.size, 0)
  const result = { root, files, skipped, total }
  if (total > TOTAL_LIMIT) {
    // Подсказка, что исключить: самые тяжёлые верхние папки
    const byTop = new Map()
    for (const file of files.filter((item) => !item.off)) { const top = file.path.includes('/') ? file.path.split('/')[0] : '(root files)'; byTop.set(top, (byTop.get(top) ?? 0) + file.size) }
    result.error = { code: 'too-large', total, limit: TOTAL_LIMIT, top: [...byTop].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([dir, size]) => ({ dir, size })) }
  }
  return result
}

/** Читает включённые файлы целиком: каждый начинается строкой «=== FILE: путь ===». При превышении потолка текста нет, есть error. */
export function readProject(rootPath, options = {}) {
  const scan = scanProject(rootPath, options)
  if (scan.error) return { ...scan, text: '' }
  const parts = []
  for (const file of scan.files) {
    if (file.off) continue
    let body = ''
    try { body = readFileSync(join(scan.root, file.path), 'utf8') } catch { continue }
    parts.push(`=== FILE: ${file.path} ===\n${body.replace(/\s+$/, '')}`)
  }
  return { ...scan, text: parts.join('\n\n') }
}

/** Путь внутри корня? Защита для «открыть файл». */
export function insideRoot(rootPath, relPath) {
  const root = resolve(String(rootPath))
  const full = resolve(root, String(relPath))
  return full === root || full.startsWith(root + sep) ? full : null
}
