// Шаблон «Пост»: одна строка → 3 угла (выбор владельца) → пост в голосе владельца (два варианта, выбор) → баннеры LinkedIn и X.
// Refkit ничего не публикует: итог — текст и баннеры, которые владелец берёт руками.
// Координаты относительные; id стабильны. Правила чистки текста — из web-craft/subskills/stop-slop (сжато, чтобы агент мог их применить сам).

export const VOICE = `Voice of the owner (draft v0.1). Written in English for outward texts.
- Structure first: name the steps or axes, then the detail.
- Roles stay separate: what the owner designed and decided, what agents did, what it is built on. Never "I built" for work agents did.
- Plain words over effective ones. If unsure whether a phrase is pretty or clear, choose clear.
- Every claim is backed by something the reader can open or try.
- Short, first person, calm, no slang, no emojis, no bullet lists.
- Audience: the post is for people who hire product designers in product teams that work with AI agents. It ends with one short line: "Open to product design roles."
- No links in the post text; the links go in the first comment.
- Cut decoration: no effect phrases, plain statements of what happened.`

export const FACTS = `Facts about Refkit, each confirmed by the project documents (CLAUDE.md, STATUS.md, the landing page). Use only these; add nothing.
1. A personal library for images, videos, articles and notes.
2. A canvas where you lay out materials and connect agent nodes into chains; chain templates exist (for example Brand book, Hypothesis check).
3. In a chain, a choice node lets the owner pick one variant; only the picked one goes on.
4. A local MCP server lets an agent in Claude Code or Codex read the library. The agent only proposes edits and memory; the owner confirms them in Refkit.
5. Memory is stored as files in the library folder, not inside the agent, so it stays when the agent changes.
6. Open source, MIT license.
7. Runs locally on a Mac.
8. This post was drafted by a Refkit chain: one line in, three angles (owner picks one), two versions (owner picks one), banners. The chain comes from a template; the line starts it.
9. Links (for the first comment only): site niko-myshkin.github.io/refkit, code github.com/niko-myshkin/refkit.`

const SLOP = `Clean the text before returning it: no filler openers, no adverbs, no passive voice, no "not X, it's Y" contrasts, no groups of three, no em dashes, no quotable one-liners at paragraph ends, no vague declaratives (name the specific thing), vary sentence length, no hashtags, no emojis.`

export const PROMPTS = {
  'a-angles': "The Line is what the owner wants to post about. Use the Facts, the Voice and the attached Refkit screenshots; take no claim from anywhere else. Propose exactly three angles for a LinkedIn post, each a different way into the topic (for example: a problem the owner hit, a design decision, a result you can open). Return a numbered list, one angle per item: a short name, then one sentence saying what the post would claim and which attached material supports it. No other text.",
  'a-post': "Write the LinkedIn post for the chosen angle, in English, 500 to 900 characters, in the owner's Voice. Ground every claim in the Facts and the attached materials; do not invent numbers, features or users. If the materials do not support a claim, leave it out. " + SLOP + " Return exactly two numbered versions that differ in how they open and how long they run (one tighter, one fuller). Each item: the full post text with no links, then a line \"First comment:\" with the two links from the Facts.",
  'b-li': "Design a LinkedIn banner for the chosen post, exactly 1200 by 627 pixels, platform page, a single fixed frame with overflow hidden. One idea: a short headline of at most 8 words taken from the post, and one reference image from the page assets, cropped to fit. Use only the colors and type of the attached references and a calm layout with generous margins. No logos of other companies, no invented screenshots, no decorative icons.",
  'b-x': "Design the same banner for X, exactly 1600 by 900 pixels (16:9), platform page, a single fixed frame with overflow hidden. Same headline and the same reference image as the LinkedIn banner, recomposed for the wider frame instead of stretched. No logos of other companies, no invented screenshots, no decorative icons.",
}
const NODE = (id, type, x, y, w, h, data) => ({ id, type, position: { x, y }, width: w, height: h, data })

/** line — строка владельца; refs — подборка материалов (полка или папка), помечается «ассеты страницы» для баннеров. */
export function postChain({ line = '', refs, voice = VOICE, facts = FACTS }) {
  const nodes = [
    NODE('t-line', 'text', 0, 0, 420, 200, { title: 'The Line', text: line }),
    NODE('t-voice', 'text', 0, 260, 420, 360, { title: 'Voice', text: voice }),
    NODE('t-facts', 'text', 0, 680, 420, 360, { title: 'Facts', text: facts }),
    NODE('g-refs', 'group', 0, 1100, 420, 460, { groupKind: refs.kind ?? 'folder', key: refs.key, name: refs.name, view: 'grid', asAssets: true }),
    NODE('a-angles', 'agent', 520, 0, 520, 760, { title: 'Three angles', fit: true, pick: true, autoPick: false, sized: true, instr: PROMPTS['a-angles'] }),
    NODE('a-post', 'agent', 1140, 0, 620, 900, { title: 'Post', fit: true, pick: true, autoPick: false, sized: true, instr: PROMPTS['a-post'] }),
    NODE('b-li', 'screen', 1860, 0, 760, 480, { title: 'Banner LinkedIn 1200×627', fit: true, designSystem: 'fluid', sized: true, instr: PROMPTS['b-li'] }),
    NODE('b-x', 'screen', 1860, 540, 760, 460, { title: 'Banner X 16:9', fit: true, designSystem: 'fluid', sized: true, instr: PROMPTS['b-x'] }),
  ]
  const edges = [
    ['t-line', 'a-angles'], ['t-voice', 'a-angles'], ['t-facts', 'a-angles'], ['g-refs', 'a-angles'],
    ['t-line', 'a-post'], ['t-voice', 'a-post'], ['t-facts', 'a-post'], ['g-refs', 'a-post'], ['a-angles', 'a-post'],
    ['a-post', 'b-li'], ['g-refs', 'b-li'], ['a-post', 'b-x'], ['g-refs', 'b-x'],
  ]
  const stages = [
    { id: 'f-inputs', label: '1 · Line, voice, materials', hue: 0, members: ['t-line', 't-voice', 't-facts', 'g-refs'] },
    { id: 'f-write', label: '2 · Angle and post (you choose)', hue: 1, members: ['a-angles', 'a-post'] },
    { id: 'f-banners', label: '3 · Banners', hue: 5, members: ['b-li', 'b-x'] },
  ]
  return { nodes, edges, stages }
}
