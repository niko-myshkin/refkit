// Короткая сводка результата ноды для карточки на холсте (2026-11-30): полный текст остаётся в раскрытии.
// fold: 'entries' — список записей через « | » (N записей и первые три); 'headings' — заголовки и сквозная линия; 'lead' — заголовок и первый абзац.
const clip = (text, max) => (text.length > max ? text.slice(0, max - 1).trimEnd() + '…' : text)
const clean = (line) => line.replace(/^\s*(?:[-*]\s+|\d+[.)]\s+|#+\s+)/, '').replace(/\*\*/g, '').trim()

/** → { head?: string, lines: string[], count?: number } */
export function summarize(fold, text) {
  const lines = String(text ?? '').split('\n').map((line) => line.trim()).filter(Boolean)
  if (fold === 'entries') {
    const entries = lines.filter((line) => (line.match(/\|/g) ?? []).length >= 2)
    if (!entries.length) return { lines: lines.slice(0, 3).map((line) => clip(clean(line), 110)) }
    // Второе поле записи — проблема: по ней видно, о чём решение; первое (дата) в сводку не берём
    return { count: entries.length, lines: entries.slice(0, 3).map((line) => clip(clean(line.split('|')[1] ?? line), 110)) }
  }
  if (fold === 'headings') {
    const through = lines.find((line) => /^through-line:/i.test(line))
    const heads = lines.filter((line) => /^(?:\d+[.)]\s|#+\s|section\s*\d*:)/i.test(line)).map((line) => clip(clean(line).replace(/^section\s*\d*:\s*/i, ''), 80))
    const shown = heads.length ? heads : lines.filter((line) => line !== through).slice(0, 8).map((line) => clip(clean(line), 80))
    return { head: through ? clip(through.replace(/^through-line:\s*/i, ''), 180) : undefined, count: heads.length || undefined, lines: shown.slice(0, 12) }
  }
  if (fold === 'lead') {
    const title = lines.find((line) => /^title:/i.test(line))
    const rest = lines.filter((line) => line !== title && !/^\d+\.$/.test(line) && !/^section:/i.test(line))
    return { head: clip(clean((title ?? rest[0] ?? '').replace(/^title:\s*/i, '')), 140), lines: [clip((title ? rest[0] ?? '' : rest[1] ?? '').replace(/^line:\s*/i, ''), 420)].filter(Boolean) }
  }
  return { lines: lines.slice(0, 3) }
}
