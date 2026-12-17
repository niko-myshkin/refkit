import { expect, it } from 'vitest'
import { postChain } from '../post-chain-template.mjs'

it('цепочка поста: связи ведут на существующие ноды, выбор стоит на углах и тексте', () => {
  const chain = postChain({ line: 'x', refs: { key: 'k', name: 'n' } })
  const ids = new Set(chain.nodes.map((node) => node.id))
  for (const [from, to] of chain.edges) { expect(ids.has(from)).toBe(true); expect(ids.has(to)).toBe(true) }
  expect(chain.nodes.filter((node) => node.data.pick).map((node) => node.id)).toEqual(['a-angles', 'a-post'])
  expect(chain.stages.flatMap((stage) => stage.members).sort()).toEqual([...ids].sort())
})
