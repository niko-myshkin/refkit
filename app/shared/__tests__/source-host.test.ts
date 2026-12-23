import { describe, expect, it } from 'vitest'
import { sourceHost } from '../../src/lib/source-host'

describe('sourceHost', () => {
  it('does not throw on half-typed links', () => {
    for (const s of ['https://', 'http://', 'https://:80']) expect(sourceHost(s)).toBe('')
  })
  it('normalises hosts', () => {
    expect(sourceHost('https://www.example.com/a')).toBe('example.com')
    expect(sourceHost('https://youtu.be/x')).toBe('youtube.com')
    expect(sourceHost('http://localhost:5173')).toBe('')
    expect(sourceHost('note text')).toBe('')
  })
})
