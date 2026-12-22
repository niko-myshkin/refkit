// Проверка демо перед публикацией: node scripts/check-demo.mjs <папка со сборкой> [--shots <папка для снимков>]
// «Папка со сборкой» — та, где лежит refkit/app/index.html (сборка VITE_SANDBOX=1 VITE_LANG=en --base /refkit/app/).
// Проходит ширины 600 / 900 / 1280 / 1440 × боковая панель свёрнута и развёрнута × панель агента закрыта и открыта на карточке
// и на ленте. Падает (код 1) на ошибках в консоли, ответах 4xx/5xx и на наезде нижней панели на панель агента или боковую.
import { createServer } from 'node:http'
import { createReadStream, existsSync, mkdirSync, statSync, writeFileSync } from 'node:fs'
import { extname, join, normalize } from 'node:path'
import { withChrome } from './cdp.mjs'

const args = process.argv.slice(2)
const shotsAt = args.indexOf('--shots')
const root = args.find((a, i) => !a.startsWith('--') && !(shotsAt >= 0 && i === shotsAt + 1))
const shotsDir = args.includes('--shots') ? args[args.indexOf('--shots') + 1] : null
if (!root || !existsSync(join(root, 'refkit/app/index.html'))) { console.error('Укажи папку, где лежит refkit/app/index.html'); process.exit(2) }
if (shotsDir) mkdirSync(shotsDir, { recursive: true })

const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2', '.mp4': 'video/mp4' }
const server = createServer((req, res) => {
  const path = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/^(\.\.[/\\])+/, '')
  const file = join(root, path)
  if (!file.startsWith(root) || !existsSync(file) || !statSync(file).isFile()) { res.writeHead(404); res.end(); return }
  res.writeHead(200, { 'content-type': types[extname(file)] ?? 'application/octet-stream', 'cache-control': 'no-store' })
  createReadStream(file).pipe(res)
})
await new Promise((r) => server.listen(5415, '127.0.0.1', r))
const base = 'http://127.0.0.1:5415/refkit/app/index.html'

const widths = [600, 900, 1280, 1440]
const routes = [['feed', '', ''], ['home', '', `[...document.querySelectorAll('button')].find((b) => (b.getAttribute('aria-label') || b.textContent).trim() === 'Home')?.click()`], ['card', '#/card/ref-1796255397743', '']]
const failures = []
let runs = 0

const probe = `(() => {
  const r = (el) => { if (!el) return null; const b = el.getBoundingClientRect(); return b.width > 0 && b.height > 0 ? { l: b.left, t: b.top, r: b.right, b: b.bottom } : null }
  const hit = (a, b) => a && b && a.l < b.r - 1 && a.r > b.l + 1 && a.t < b.b - 1 && a.b > b.t + 1
  const bar = r(document.querySelector('[role=toolbar][aria-label=Actions]'))
  const agent = r(document.querySelector('[data-agent-panel], aside[aria-label="Library agent"]'))
  const side = r(document.querySelector('[data-slot=sidebar-container]'))
  const pill = r([...document.querySelectorAll('p.fixed')].find((p) => p.textContent.startsWith('Demo')))
  const bad = performance.getEntriesByType('resource').filter((e) => e.responseStatus >= 400).map((e) => e.responseStatus + ' ' + e.name.replace(location.origin, ''))
  return { bar, agent, side, hitAgent: hit(bar, agent), hitSide: hit(bar, side), hitPill: hit(bar, pill), offscreen: bar ? bar.l < 0 || bar.r > innerWidth : false, errors: window.__errs || [], bad }
})()`

await withChrome(async (page) => {
  await page.send('Page.addScriptToEvaluateOnNewDocument', { source: `window.__errs = []; const e = console.error; console.error = (...a) => { window.__errs.push(a.map(String).join(' ').slice(0, 200)); e(...a) }; addEventListener('error', (ev) => window.__errs.push(String(ev.message))); addEventListener('unhandledrejection', (ev) => window.__errs.push('unhandled: ' + String(ev.reason)))` })
  for (const width of widths) for (const [routeName, hash, action] of routes) for (const wantSide of ['collapsed', 'expanded']) for (const agent of [false, true]) {
    if (width <= 600 && wantSide === 'expanded') continue // на узком окне боковой панели нет, только лист
    const name = `${width}-${routeName}-side-${wantSide}-agent-${agent ? 'open' : 'closed'}`
    await page.open(`${base}?run=${++runs}${hash}`, width, 800)
    if (width > 600) {
      const state = await page.eval(`document.querySelector('[data-slot=sidebar]')?.getAttribute('data-state') ?? ''`)
      if (state && state !== wantSide) { await page.eval(`document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'b', metaKey: true, ctrlKey: true, bubbles: true }))`); await new Promise((r) => setTimeout(r, 1200)) }
    }
    if (width > 600 && (await page.eval(`document.querySelector('[data-slot=sidebar]')?.getAttribute('data-state') ?? ''`)) !== wantSide) failures.push(name + ': боковая панель не переключилась')
    if (action) { await page.eval(action); await new Promise((r) => setTimeout(r, 1500)) }
    if (agent) { await page.eval(`document.querySelector('button[aria-label="Library agent"]')?.click()`); await new Promise((r) => setTimeout(r, 2500)) }
    const result = await page.eval(probe)
    const problems = []
    if (agent && !result.agent) problems.push('панель агента не открылась')
    if (result.hitAgent) problems.push('нижняя панель наезжает на панель агента')
    if (result.hitSide) problems.push('нижняя панель наезжает на боковую')
    if (result.hitPill) problems.push('нижняя панель наезжает на плашку «Demo»')
    if (result.offscreen) problems.push('нижняя панель вышла за экран')
    for (const message of result.errors) problems.push('консоль: ' + message)
    for (const message of result.bad) problems.push('запрос: ' + message)
    if (shotsDir) writeFileSync(join(shotsDir, `${name}.png`), Buffer.from((await page.send('Page.captureScreenshot', { format: 'png' })).data, 'base64'))
    console.log(`${problems.length ? 'FAIL' : 'ok  '} ${name}${problems.length ? '\n     ' + [...new Set(problems)].join('\n     ') : ''}`)
    if (problems.length) failures.push(name)
  }
})
server.close()
console.log(failures.length ? `\nУпало: ${failures.length} из ${runs}` : `\nВсё чисто: ${runs} проходов`)
process.exit(failures.length ? 1 : 0)
