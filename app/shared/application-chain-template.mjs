// Шаблон «Вакансия → пакет отклика» (2026-11-30): вакансия + профиль + кейсы → компания (веб) → совпадения и пробелы → угол (выбор) → письмо (выбор) → страница «Why me».
// Ничего не отправляет: итог — текст и страница, которые владелец берёт руками. Координаты относительные; id стабильны.
// Правила чистки текста — из web-craft/subskills/stop-slop (сжато, чтобы агент мог их применить сам).

const SLOP = `Clean the text before returning it: no filler openers, no adverbs, no passive voice, no "not X, it's Y" contrasts, no groups of three, no em dashes, no quotable one-liners at paragraph ends, no vague declaratives (name the specific thing), vary sentence length, no hashtags, no emojis.`

export const PROMPTS = {
  'a-company': "Using web search, describe the company that posted the Vacancy: what the product is, who uses it, what the company is building now. Return 3 to 5 facts, one per line: the fact, then the source URL. Take only what a source says; where you find nothing, write: no source found. Facts only: no opinion, no verdict, no guessing. Plain text, no markdown.",
  'a-fit': "Check the Vacancy against the Profile and the Cases. For every line under Requirements and under Would be a plus, write one row: Requirement | Evidence | Source. Evidence quotes a fact from the Profile or the Cases and Source names which one. Where the inputs do not support the requirement, write Gap in Evidence and one plain sentence on what is missing in Source. Never infer years, numbers, employers, healthcare or research experience that the inputs do not state. No verdict on whether to apply. Plain text rows, no markdown, no table syntax.",
  'a-angle': "From the Fit, the Company facts and the Cases, propose exactly three angles for the application, each a different way to open: which one case to show and what hooks the reader at this product. Return a numbered list, one angle per item: a short name; then one sentence naming the case; one sentence saying why it matters for this product (a Company fact or a Vacancy line); then a line starting 'Evidence:' that names the Profile or Cases line it rests on. Only what the inputs support. No other text.",
  'a-letter': "Write a short cover letter to the hiring team for the chosen angle, in English, 120 to 180 words, in the owner's Voice (see the Profile). Open with the product or the problem, not with 'I'. Keep the roles apart: what the owner designed and decided, what agents did, what it is built on. Use only the Profile, the Cases, the Company facts and the chosen angle. Say the gaps from the Fit that matter in one plain sentence; do not hide them. No salary, no names of past employers, no numbers the inputs do not state. End with one line: the portfolio site. " + SLOP + " Return exactly two numbered versions that differ in how they open and how long they run (one tighter near 120 words, one fuller near 180).",
  's-pager': "Build a one-page 'Why me for <Company>' from the section kit, in this order: Header, Hero, Split, Split, Split, Split, Cta, Footer. Header: the owner's name. Hero: headline 'Why me for' plus the company name, one sentence below it from the chosen Letter. The first three Splits are the three strongest matches from the Fit: kicker is the requirement, title is one plain sentence, points are the evidence lines as written, each with its link when the Cases give one. The fourth Split is the chosen case from the angle: its title, two facts from the Cases, and its image from the case images attached as page assets. Cta: the contact line from the Profile. Footer: the owner's name. Use only text from the Fit, the Letter, the Angle, the Cases and the Profile; show gaps only if the Fit lists them as matches with limits; invent nothing. Style: take colors, type feel, corners and mood from the Site style (note and screenshot): " + "dark ground, very large tight sans headline, rounded large cards, quiet grey body text, one outlined button.",
}
const NODE = (id, type, x, y, w, h, data) => ({ id, type, position: { x, y }, width: w, height: h, data })

/** vacancy, profile, cases, siteStyle — тексты входов; style и images — папки-ассеты {key, name}. Одна горизонтальная линия, центры на y=500. */
export function applicationChain({ vacancy = '', profile = '', cases = '', siteStyle = '', style, images, company = 'the company' }) {
  const M = 'claude-sonnet'
  const nodes = [
    NODE('t-vacancy', 'text', 0, 0, 400, 480, { title: 'Vacancy', text: vacancy }),
    NODE('t-profile', 'text', 0, 520, 400, 480, { title: 'Profile', text: profile }),
    NODE('t-cases', 'text', 480, 0, 400, 480, { title: 'Cases', text: cases }),
    NODE('t-style', 'text', 480, 520, 400, 240, { title: 'Site style', text: siteStyle }),
    NODE('g-style', 'group', 480, 800, 400, 200, { groupKind: 'folder', key: style.key, name: style.name, view: 'grid', asAssets: true }),
    NODE('g-images', 'group', 960, 0, 400, 1000, { groupKind: 'folder', key: images.key, name: images.name, view: 'grid', asAssets: true }),
    NODE('a-company', 'agent', 1480, 0, 480, 1000, { title: 'Company (web)', fit: true, web: true, sized: true, model: M, instr: PROMPTS['a-company'] }),
    NODE('a-fit', 'agent', 2080, 0, 560, 1000, { title: 'Fit: matches and gaps', fit: true, sized: true, model: M, instr: PROMPTS['a-fit'] }),
    NODE('a-angle', 'agent', 2760, 0, 520, 1000, { title: 'Angle (you pick)', fit: true, sized: true, model: M, pick: true, autoPick: false, instr: PROMPTS['a-angle'] }),
    NODE('a-letter', 'agent', 3400, 0, 560, 1000, { title: 'Letter (you pick)', fit: true, sized: true, model: M, pick: true, autoPick: false, instr: PROMPTS['a-letter'] }),
    NODE('s-pager', 'screen', 4080, -100, 900, 1200, { title: `Why me for ${company}`, fit: true, designSystem: 'landing', sized: true, model: M, instr: PROMPTS['s-pager'] }),
  ]
  const edges = [
    ['t-vacancy', 'a-company'],
    ['t-vacancy', 'a-fit'], ['t-profile', 'a-fit'], ['t-cases', 'a-fit'], ['a-company', 'a-fit'],
    ['a-fit', 'a-angle'], ['a-company', 'a-angle'], ['t-cases', 'a-angle'],
    ['a-angle', 'a-letter'], ['a-fit', 'a-letter'], ['a-company', 'a-letter'], ['t-profile', 'a-letter'], ['t-cases', 'a-letter'],
    ['a-letter', 's-pager'], ['a-angle', 's-pager'], ['a-fit', 's-pager'], ['t-cases', 's-pager'], ['t-profile', 's-pager'], ['t-style', 's-pager'], ['g-style', 's-pager'], ['g-images', 's-pager'],
  ]
  const stages = [
    { id: 'f-inputs', label: '1 · Vacancy, profile, cases, style', hue: 0, members: ['t-vacancy', 't-profile', 't-cases', 't-style', 'g-style', 'g-images'] },
    { id: 'f-company', label: '2 · Company (web, facts only)', hue: 1, members: ['a-company'] },
    { id: 'f-fit', label: '3 · Fit', hue: 3, members: ['a-fit'] },
    { id: 'f-letter', label: '4 · Angle and letter (you pick)', hue: 2, members: ['a-angle', 'a-letter'] },
    { id: 'f-page', label: '5 · One-pager', hue: 5, members: ['s-pager'] },
  ]
  return { nodes, edges, stages }
}
