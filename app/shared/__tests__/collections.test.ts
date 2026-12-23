import { expect, it } from 'vitest'
import { defaultCollections, defaultCollectionsEn, starterCollections } from '../../src/lib/collections'

it('новая английская библиотека получает английский словарь, русская остаётся прежней', () => {
  expect(starterCollections('en')).toBe(defaultCollectionsEn)
  expect(starterCollections('ru')).toBe(defaultCollections)
  expect(defaultCollections.map((item) => item.name)).toEqual(['Данные', 'Контролы', 'Типографика', 'Моушен', 'ИИ и агенты', 'UX', 'Фронтенд'])
})

it('в обоих словарях одно и то же число тегов и одни и те же типы', () => {
  expect(defaultCollectionsEn.map((item) => item.types)).toEqual(defaultCollections.map((item) => item.types))
})
