import { expect, test } from 'vitest'
import { cascadeFree } from '../../src/lib/node-spot'

test('free spot stays put', () => {
  expect(cascadeFree([], { x: 10, y: 10 })).toEqual({ x: 10, y: 10 })
})
test('stacked inserts cascade, also when widths differ', () => {
  const first = cascadeFree([], { x: 100, y: 100 }, 320)
  const second = cascadeFree([{ ...first, width: 320 }], { x: 140, y: 100 }, 240)
  expect(second.x).toBeGreaterThan(140)
  expect(second.y).toBeGreaterThan(100)
  const third = cascadeFree([{ ...first, width: 320 }, { ...second, width: 240 }], { x: 100, y: 100 }, 320)
  expect(third).toEqual({ x: 164, y: 164 })
})
