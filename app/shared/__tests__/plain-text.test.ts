import { expect, test } from 'vitest'
import { tidyText, withBlockBreaks } from '../../extension/plain-text'

test('neighbouring blocks stay apart', () => {
  const html = '<div><h2>Question what’s next</h2><p>Your thinking partner</p><ul><li>One</li><li>Two</li></ul></div>'
  const flat = withBlockBreaks(html).replace(/<[^>]+>/g, '')
  expect(tidyText(flat)).toBe('Question what’s next\nYour thinking partner\nOne\nTwo')
})
test('spaces collapse inside lines, blank runs shrink', () => {
  expect(tidyText('a   b\t c\n\n\n\nd')).toBe('a b c\n\nd')
})
