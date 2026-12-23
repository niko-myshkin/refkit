// Readability's textContent glues neighbouring blocks together ("Question what's nextYour thinking partner…"):
// put a line break after every block element first, then flatten the spaces inside lines.
const BLOCKS = /<\/(p|div|li|h[1-6]|section|article|tr|blockquote|pre|ul|ol|table|figure|figcaption|header|footer)>|<br\s*\/?>/gi

export const withBlockBreaks = (html: string) => html.replace(BLOCKS, (tag) => `${tag}\n`)

export const tidyText = (text: string) =>
  text.replace(/[ \t\f\v\u00a0]+/g, ' ').replace(/ ?\n ?/g, '\n').replace(/\n{3,}/g, '\n\n').trim()
