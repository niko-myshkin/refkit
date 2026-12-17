// Шаблон «Проект → кейс» (2026-11-30, решения: 01_strategy/grill-project-to-case-2026-11-30.md):
// файлы проекта → хронология и решения со ссылками на файлы → структура со сквозной линией (её выбирает агент) → полный текст (одна версия, без развилок: запуск Run all) → страница кейса.
// Вопросов в нодах нет: «зачем» и «что было трудно» агент берёт только из файлов; чего нет — метка [нужна твоя фраза: …].
// Файлы проекта кладутся в текстовые ноды целиком (папка из заметок отдаёт агенту только первые 1500 знаков каждой). Координаты относительные; id стабильны.

const SLOP = `Clean the text before returning it: no filler openers, no adverbs, no passive voice, no "not X, it's Y" contrasts, no groups of three, no em dashes, no quotable one-liners at paragraph ends, no vague declaratives (name the specific thing), vary sentence length, no hashtags, no emojis.`

export const GAP_MARK = '[нужна твоя фраза: …]'

export const PROMPTS = {
  'a-facts': "From the full project files (the Project files node; each file starts with a line '=== FILE: <path> ==='), pull out the key facts for the case focus given in the Focus node, not a chronology, in two buckets. Facts about other parts of the product are kept only as short context. Bucket 1 starts with the line 'FOR THE CASE' and has five parts, each starting with a line '<n>. <name>': 1. Product and audience. 2. Problem. 3. Key decisions: 4 to 6, each with the options that were dropped and why. 4. What already works (as of the latest files). 5. Limits: 2 or 3 limits of the product itself, each next to the decision that caused it; not bugs. Bucket 2 starts with the line 'INTERNAL, DO NOT USE' and lists, in short lines, everything from the owner's working notes: to-dos, bugs, notes to self, demo settings, the state of files, money, models and their failures, the current work on the chains. Anything that is not the product's story goes to bucket 2. Up to two pages in total, English. After each fact in bucket 1 put the file in brackets, for example (grill-mcp.md). Use only what the files say; where a part is missing write: not in the files. Keep the roles apart: what the owner decided, what agents did. No metrics, users or quotes that the files do not contain. Plain text, no markdown.",
  'a-structure': "Plan the case from the Key facts and the Case skill, around the Focus node: the rest of the product appears only as context. Use only the 'FOR THE CASE' bucket of the Key facts; ignore the 'INTERNAL, DO NOT USE' bucket completely. First choose the through-line yourself, one sentence the whole case carries, and write it as the first line: 'Through-line: ...'. Then 8 to 12 sections that follow the structure of the Case skill. Per section: the heading (a claim), the goal in one sentence, the 2 to 4 facts it uses with their files, the frame it uses (an exact title from the page assets) or 'no frame', and one line 'Gap:' where the facts are missing. Length: 900 to 1,200 words. Cut the weakest decision before going over. Plain text, no markdown.",
  'a-draft': "Write the case from the Structure and the Key facts, by the Case skill, around the Focus node: the rest of the product appears only as context. Use only the 'FOR THE CASE' bucket of the Key facts; ignore the 'INTERNAL, DO NOT USE' bucket completely. Return ONE version, 900 to 1,200 words, without a number. The first two lines are 'Title: Refkit' and 'Line: <one sentence on what it is and for whom>'. Then each section is a line 'Section: <heading>' followed by its paragraphs, and where a frame belongs a line 'Frame: <exact title of the frame>'. Plain text, no markdown. Finish with a line 'Gaps: <number of markers>'.",
  's-case': "Build the case page from the section kit, from the Draft. The first screen: the Title as the H1, the Line under it as one sentence, then a placeholder for a video (an empty 16:9 box with a play mark and the caption 'Video: 90 seconds'; no real video). Then the sections in the order of the Draft, each heading as written. Use the text exactly as written. Every marker '[нужна твоя фраза: …]' stays visible as a highlighted placeholder line, never removed and never filled in. Each 'Frame:' line places the real frame of that title; the real frames are attached as page assets: use only those images, each at most once, with a short caption from the Draft (no dates, no file names). No other images, no invented numbers, no logos of other companies. A wide calm layout with large images and captions between the sections.",
}
const NODE = (id, type, x, y, w, h, data) => ({ id, type, position: { x, y }, width: w, height: h, data })

/** project — группа-папка на диске (group, groupKind 'disk') {path, exclude, off}: путь на диске, текст файлов в доске не хранится (сервер читает папку при запуске, каждый файл начинается «=== FILE: путь ==="),
 *  skill — текст Case skill (shared/case-skill.md), skillChips — его части; frames — папка кадров {key, name}.
 *  Три входа → Key facts (читает только папку) → Structure → Draft → страница; Structure и Draft получают Key facts + Case skill + Frames.
 *  Одна линия, центры на y=500; высоты входов — по содержимому. */
export function projectCaseChain({ project, skill = '', skillChips = [], frames, title = 'Case page', focus = '' }) {
  const M = 'claude-sonnet'
  const rows = (chips) => Math.max(1, Math.ceil(chips.length / 3))
  const chipH = (chips) => 64 + rows(chips) * 30
  const hFiles = 250, hSkill = chipH(skillChips), hFrames = 300
  const top = 500 - Math.round((hFiles + hSkill + 120 + hFrames + 120) / 2)
  const nodes = [
    NODE('g-files', 'group', 0, top, 360, hFiles, { groupKind: 'disk', sized: true, name: 'Project files', path: project.path, exclude: project.exclude ?? [], off: project.off ?? [] }),
    NODE('t-skill', 'text', 0, top + hFiles + 40, 360, hSkill, { title: 'Case skill', text: skill, chips: skillChips }),
    NODE('t-focus', 'text', 0, top + hFiles + hSkill + 80, 360, 120, { title: 'Focus', text: focus }),
    NODE('g-frames', 'group', 0, top + hFiles + hSkill + 240, 360, hFrames, { groupKind: 'folder', key: frames.key, name: frames.name, view: 'grid', asAssets: true }),
    NODE('a-facts', 'agent', 480, 340, 600, 320, { title: 'Key facts', fit: true, sized: true, fold: 'headings', model: M, instr: PROMPTS['a-facts'] }),
    NODE('a-structure', 'agent', 1200, 340, 600, 320, { title: 'Structure', fit: true, sized: true, fold: 'headings', model: M, instr: PROMPTS['a-structure'] }),
    NODE('a-draft', 'agent', 1920, 340, 620, 320, { title: 'Draft', fit: true, sized: true, fold: 'lead', model: M, instr: PROMPTS['a-draft'] }),
    NODE('s-case', 'screen', 2660, -200, 900, 1400, { title, fit: true, designSystem: 'fluid', sized: true, model: M, instr: PROMPTS['s-case'] }),
  ]
  const edges = [
    ['g-files', 'a-facts'], ['t-focus', 'a-facts'], ['t-focus', 'a-structure'], ['t-focus', 'a-draft'],
    ['a-facts', 'a-structure'], ['t-skill', 'a-structure'], ['g-frames', 'a-structure'],
    ['a-structure', 'a-draft'], ['a-facts', 'a-draft'], ['t-skill', 'a-draft'],
    ['a-draft', 's-case'], ['a-structure', 's-case'], ['g-frames', 's-case'],
  ]
  const stages = [
    { id: 'f-sources', label: '1 · Inputs: files, skill, frames', hue: 0, members: ['g-files', 't-skill', 't-focus', 'g-frames'] },
    { id: 'f-facts', label: '2 · Key facts', hue: 1, members: ['a-facts'] },
    { id: 'f-structure', label: '3 · Structure', hue: 4, members: ['a-structure'] },
    { id: 'f-draft', label: '4 · Draft', hue: 2, members: ['a-draft'] },
    { id: 'f-case', label: '5 · Case page', hue: 5, members: ['s-case'] },
  ]
  return { nodes, edges, stages }
}
