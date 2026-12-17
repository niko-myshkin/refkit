// Шаблон «Брендбук»: Brief и References → выбор Lettering → выбор палитры и шрифтов → Brand book.
// Координаты относительные; id стабильны.
import { PAIR_NAMES } from './font-pairs.mjs'

export const PROMPTS = {
  'a-lettering': "Study the Brief and attached lettering references. Propose three original visual ideas for a custom wordmark of the product name in CAPITAL LETTERS. Derive each idea from a specific shape, rhythm or typographic move visible in the references and a specific trait from the Brief. Do not start from an existing Refkit wordmark, copy a reference logo or assign generic style categories. Return exactly three numbered items. For each item use a short distinctive name, then a line beginning 'Lettering:' that describes the full word's silhouette, letter construction, spacing and the reference moves you are adapting. Mention only letters that actually occur in the product name. Make the ideas meaningfully different while keeping the same quality bar. No symbol, monogram or extra text.",
  'a-palette': "Use the Brief, reference images and the selected wordmark to propose exactly three distinct color and typography systems. The wordmark is custom lettering; Pair is for headlines and body text around it. Take colors from the references when possible, and keep readable contrast between Background and Text, Surface and Text, Accent and its ink. Each option must be a coherent palette, not just a different accent. Return a numbered list, one option per item, exactly these fields on separate lines:\n1. **Short name** — one sentence describing its character.\nBackground: #RRGGBB\nSurface: #RRGGBB\nText: #RRGGBB\nAccent: #RRGGBB\nSupport: #RRGGBB\nPair: exactly one of these pairs (display + body), with a different pair for each option: " + PAIR_NAMES.join('; ') + "\nVerdict: one sentence on why these colors and fonts fit the Brief and the selected lettering. No other text. Do not invent another logo or symbol.",
  'b-book': "Build the brand book page from the section kit and the Brief, chosen Lettering, chosen Palette & type and references, in this order: BookCover, Logo, Construction, LogoMisuse, Colors, Typography, Voice, Applications, Moodboard, InUse. Create the brand idea, three traits and voice inside this step, grounded in those inputs; there is no separate System & voice node. Pass the selected Wordmark asset as wordmark to BookCover, Logo, Construction, LogoMisuse and Applications. Never crop a letter from the wordmark. If an approved transparent Brand mark asset is supplied, pass it as mark to BookCover, Logo, Construction, LogoMisuse and Applications, while keeping the full Wordmark asset as wordmark. Without that asset, present only the full wordmark and do not claim there is a standalone icon. Construction must describe the original lettering and make no claim about a geometric grid. For Moodboard, use up to four reference page assets from Pins, with their source names and one specific design observation per caption. When reference assets are supplied, Moodboard items must not be empty; do not use the Wordmark asset as a reference. Theme: pass the chosen Background, Surface, Text, Accent, Support and Pair to Page; use soft corners. Colors must list exactly these chosen five colors with roles and uses; do not replace or invent them. Name is exactly the Name from the Brief. Derive clear-space and minimum-size rules from the actual lettering, with no invented grid or measurements presented as facts. Return only the page code.",
}
const NODE = (id, type, x, y, w, h, data) => ({ id, type, position: { x, y }, width: w, height: h, data })

/** Собирает цепочку. brief — заметка владельца; refs — папка или подборка референсов.
 *  Подборка помечена «ассеты страницы» для мудборда. */
export function brandbookChain({ brief = '', refs }) {
  const nodes = [
    NODE('t-brief', 'text', 0, 0, 420, 380, { title: 'Brief', text: brief }),
    NODE('g-refs', 'group', 0, 440, 420, 460, { groupKind: refs.kind ?? 'folder', key: refs.key, name: refs.name, view: 'grid', asAssets: true }),
    NODE('a-lettering', 'agent', 520, 0, 520, 880, { title: 'Lettering', fit: true, pick: true, autoPick: false, brandVisual: 'wordmark', sized: true, instr: PROMPTS['a-lettering'] }),
    NODE('a-palette', 'agent', 1140, 0, 620, 880, { title: 'Palette & type', fit: true, pick: true, autoPick: false, sized: true, instr: PROMPTS['a-palette'] }),
    NODE('b-book', 'screen', 1860, 0, 900, 820, { title: 'Brand book', fit: true, designSystem: 'brandbook', sized: true, instr: PROMPTS['b-book'] }),
  ]
  const edges = [
    ['t-brief', 'a-lettering'], ['g-refs', 'a-lettering'],
    ['t-brief', 'a-palette'], ['g-refs', 'a-palette'], ['a-lettering', 'a-palette'],
    ['t-brief', 'b-book'], ['g-refs', 'b-book'], ['a-lettering', 'b-book'], ['a-palette', 'b-book'],
  ]
  const stages = [
    { id: 'f-inputs', label: '1 · Brief & references', hue: 0, members: ['t-brief', 'g-refs'] },
    { id: 'f-brand', label: '2 · Choose', hue: 1, members: ['a-lettering', 'a-palette'] },
    { id: 'f-book', label: '3 · Book', hue: 5, members: ['b-book'] },
  ]
  return { nodes, edges, stages }
}
