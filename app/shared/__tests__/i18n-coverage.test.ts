import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { en } from '../../src/lib/i18n-en'

// Английская версия показывает русский, если ключа нет в словаре: так в демо попадают русские подписи.
// Тест находит все t('…') с кириллицей в src и требует перевод для каждой.
const src = join(__dirname, '../../src')

function files(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name)
    if (entry.isDirectory()) return files(path)
    return /\.tsx?$/.test(entry.name) && !entry.name.startsWith('i18n') ? [path] : []
  })
}

describe('i18n-en covers every t(...) key', () => {
  it('has no Russian keys without an English translation', () => {
    const missing = new Set<string>()
    for (const file of files(src)) {
      const code = readFileSync(file, 'utf8')
      for (const match of code.matchAll(/\bt\('((?:[^'\\]|\\.)*)'/g)) {
        const key = new Function(`return '${match[1]}'`)() as string
        if (/[А-Яа-яЁё]/.test(key) && !(key in en)) missing.add(key)
      }
    }
    expect([...missing]).toEqual([])
  })
})
