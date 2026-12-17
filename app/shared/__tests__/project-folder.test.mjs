import { mkdirSync, mkdtempSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, it } from 'vitest'
import { FILE_LIMIT, TOTAL_LIMIT, insideRoot, isExcluded, readProject, scanProject } from '../project-folder.mjs'

const make = () => {
  const root = mkdtempSync(join(tmpdir(), 'pf-'))
  mkdirSync(join(root, 'docs')); mkdirSync(join(root, 'node_modules')); mkdirSync(join(root, '.git')); mkdirSync(join(root, 'snapshots'))
  writeFileSync(join(root, 'README.md'), 'hello'); writeFileSync(join(root, 'docs', 'a.md'), 'alpha'); writeFileSync(join(root, 'docs', 'b.json'), '{"b":1}')
  writeFileSync(join(root, 'node_modules', 'x.md'), 'no'); writeFileSync(join(root, '.git', 'y.md'), 'no'); writeFileSync(join(root, 'snapshots', 's.md'), 'snap')
  writeFileSync(join(root, 'code.ts'), 'x'); writeFileSync(join(root, 'img.png'), 'x')
  return root
}

it('читает только текстовые файлы, пропускает служебные папки и бинарники', () => {
  const scan = scanProject(make())
  expect(scan.files.map((f) => f.path)).toEqual(['docs/a.md', 'docs/b.json', 'README.md', 'snapshots/s.md'])
  expect(scan.error).toBeUndefined()
})
it('исключения: по имени сегмента, по префиксу и по расширению', () => {
  expect(isExcluded('snapshots/s.md', ['snapshots'])).toBe(true)
  expect(isExcluded('a/snapshots/s.md', ['snapshots'])).toBe(true)
  expect(isExcluded('docs/a.md', ['docs/b.json'])).toBe(false)
  expect(isExcluded('docs/b.json', ['docs'])).toBe(true)
  expect(isExcluded('docs/b.json', ['*.json'])).toBe(true)
  expect(isExcluded('HANDOFF-2026-10-09.md', ['HANDOFF-2026-10-*'])).toBe(true)
  expect(isExcluded('01_strategy/grill-a.md', ['01_strategy/grill-*'])).toBe(true)
  expect(isExcluded('01_strategy/other.md', ['01_strategy/grill-*'])).toBe(false)
  const scan = scanProject(make(), { exclude: ['snapshots', '*.json'] })
  expect(scan.files.map((f) => f.path)).toEqual(['docs/a.md', 'README.md'])
})
it('выключенный файл остаётся в списке, но не читается и не считается', () => {
  const root = make()
  const scan = scanProject(root, { off: ['docs/a.md'] })
  expect(scan.files.find((f) => f.path === 'docs/a.md')?.off).toBe(true)
  const read = readProject(root, { off: ['docs/a.md'] })
  expect(read.text).toContain('=== FILE: README.md ===\nhello')
  expect(read.text).not.toContain('alpha')
})
it('файл больше потолка пропускается и попадает в skipped.large', () => {
  const root = make(); writeFileSync(join(root, 'big.md'), 'x'.repeat(FILE_LIMIT + 1))
  const scan = scanProject(root)
  expect(scan.skipped.large.map((f) => f.path)).toEqual(['big.md'])
  expect(scan.files.some((f) => f.path === 'big.md')).toBe(false)
})
it('общий потолок: ошибка с подсказкой, что исключить, и без текста', () => {
  const root = make(); mkdirSync(join(root, 'heavy'))
  for (let at = 0; at < 4; at += 1) writeFileSync(join(root, 'heavy', `f${at}.md`), 'x'.repeat(Math.floor(TOTAL_LIMIT / 3)))
  const read = readProject(root)
  expect(read.error?.code).toBe('too-large')
  expect(read.error?.top?.[0].dir).toBe('heavy')
  expect(read.text).toBe('')
  expect(readProject(root, { exclude: ['heavy'] }).error).toBeUndefined()
})
it('плохой путь и ссылки: нет ошибки падения, симлинки не читаются', () => {
  expect(scanProject('relative/path').error?.code).toBe('bad-path')
  expect(scanProject('/definitely/not/here').error?.code).toBe('missing')
  const root = make(); symlinkSync(join(root, 'docs'), join(root, 'link'))
  expect(scanProject(root).files.some((f) => f.path.startsWith('link/'))).toBe(false)
})
it('insideRoot не пускает наружу', () => {
  expect(insideRoot('/a/b', 'c/d.md')).toBe('/a/b/c/d.md')
  expect(insideRoot('/a/b', '../x')).toBeNull()
})
