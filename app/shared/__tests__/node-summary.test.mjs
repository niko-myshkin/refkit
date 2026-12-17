import { expect, it } from 'vitest'
import { summarize } from '../node-summary.mjs'

it('entries: число записей и проблемы первых трёх без дат', () => {
  const text = '2026-09-22 | Что строить | А, Б | А | Дёшево | brief.md\n2026-09-24 | Как попадает к агенту | В, Г | В | Просто | decisions.md\nпросто строка\n2026-09-25 | Куда двигать | Д | Д | Ясно | x.md\n2026-09-26 | Четвёртая | а | б | в | y.md'
  const out = summarize('entries', text)
  expect(out.count).toBe(4)
  expect(out.lines).toEqual(['Что строить', 'Как попадает к агенту', 'Куда двигать'])
})
it('headings: сквозная линия и заголовки секций', () => {
  const out = summarize('headings', 'Through-line: the agent proposes\n1. The problem\nGoal: x\n2. The idea\n3. How it works')
  expect(out.head).toBe('the agent proposes')
  expect(out.lines).toEqual(['The problem', 'The idea', 'How it works'])
})
it('lead: заголовок и первый абзац', () => {
  const out = summarize('lead', 'Title: Agents propose, I confirm\nSection: Problem\nReferences sit in folders and the agent cannot see them.\nSecond.')
  expect(out.head).toBe('Agents propose, I confirm')
  expect(out.lines).toEqual(['References sit in folders and the agent cannot see them.'])
})
it('lead: метка Line: не попадает в сводку', () => {
  expect(summarize('lead', 'Title: Refkit\nLine: A library for your agent.\nSection: A').lines).toEqual(['A library for your agent.'])
})
