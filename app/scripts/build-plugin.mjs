// Собирает плагин Claude Code в Refkit/plugin: MCP одним файлом (без node_modules) и скилл case-study из shared/case-skill.md.
// Запуск: node scripts/build-plugin.mjs (из app/). Собранный файл коммитится, чтобы установка из репо не требовала сборки.
import { build } from 'esbuild'
import { copyFileSync, mkdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
const app = join(import.meta.dirname, '..')
const plugin = join(app, '..', 'plugin')
mkdirSync(join(plugin, 'server'), { recursive: true })
await build({
  entryPoints: [join(app, 'mcp', 'server.mjs')], bundle: true, platform: 'node', format: 'esm', target: 'node20', minify: false,
  outfile: join(plugin, 'server', 'server.mjs'),
  banner: { js: "import { createRequire } from 'module'; const require = createRequire(import.meta.url);" },
  define: { 'process.env.REFKIT_BUNDLED': '"1"' },
  logLevel: 'warning',
})
mkdirSync(join(plugin, 'skills', 'case-study'), { recursive: true })
copyFileSync(join(app, 'shared', 'case-skill.md'), join(plugin, 'skills', 'case-study', 'SKILL.md'))
console.log('server.mjs', Math.round(statSync(join(plugin, 'server', 'server.mjs')).size / 1024), 'KB; skill case-study copied')
