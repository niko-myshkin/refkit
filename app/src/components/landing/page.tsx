import type { CSSProperties, ReactNode } from 'react'
import { FONT_PAIRS, cssFamily } from '../../../shared/font-pairs.mjs'

// Набор секций лендинга (2026-10-27): агент не верстает страницу, а собирает её из этих секций, подставляя текст, кадры и тему из выбранного направления.
// Вёрстка (сетка, отступы, ритм) зашита здесь, поэтому страница каждый раз ровная, а токенов на неё уходит меньше. Все цвета, шрифты и скругления — из темы <Page>.
const luminance = (hex: string) => { const [r, g, b] = [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b }
const inkOn = (hex: string) => { const l = luminance(hex); return 1.05 / (l + 0.05) >= (l + 0.05) / 0.057 ? '#ffffff' : '#141414' }
/** Контраст двух цветов #RRGGBB по WCAG (от 1 до 21): для плашек цвета в брендбуке, считается кодом, а не моделью */
export const contrast = (a: string, b: string) => { const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x); return (hi + 0.05) / (lo + 0.05) }

export interface PageProps {
  /** Акцентный цвет направления, #RRGGBB: используется один раз на экран, на главной кнопке */
  accent: string
  /** Шрифтовая пара направления, строкой из списка: например "Newsreader + Hanken Grotesk" */
  pair: string
  /** Скругление кнопок и карточек: sharp, soft или pill */
  corners: 'sharp' | 'soft' | 'pill'
  /** Полная палитра брендбука; остальные страницы сохраняют свою стандартную тёмную тему. */
  palette?: { background: string; surface: string; text: string; support: string }
  children: ReactNode
}

const RADIUS = { sharp: ['2px', '4px'], soft: ['8px', '14px'], pill: ['999px', '20px'] } as const

// Токены лендинга — единственное место со значениями: секции берут только var(--lp-*). Тема направления заполняет их и токены shadcn,
// поэтому и макеты приложения (компоненты ui внутри Page) выглядят в цветах и шрифтах выбранного направления.
// Телефон (≤640 px): крупные размеры и поля сжимаются; !important нужен, потому что токены Page заданы инлайном
// Планшет (≤1024 px) — промежуточная ступень; на телефоне кадр продукта показывает фрагмент 4:3 от левого верхнего угла, а не весь экран в 2 px текста (аудит 2026-12-02)
const PHONE = '@media(max-width:1024px){.lp-page{--lp-fs-hero:56px!important;--lp-fs-hero-lg:64px!important;--lp-fs-h2:40px!important;--lp-fs-h2-lg:40px!important;--lp-fs-statement:30px!important;--lp-section-y:96px!important}}@media(max-width:640px){.lp-page{--lp-fs-hero:40px!important;--lp-fs-hero-lg:44px!important;--lp-fs-h2:30px!important;--lp-fs-h2-lg:30px!important;--lp-fs-statement:22px!important;--lp-gutter:20px!important;--lp-section-y:56px!important;--lp-gap:32px!important}.lp-frame img{aspect-ratio:4/3;object-fit:cover;object-position:left top}}'
export function Page({ accent, pair, corners, palette, children }: PageProps) {
  const faces = FONT_PAIRS[pair] ?? FONT_PAIRS['Newsreader + Hanken Grotesk']
  const [button, card] = RADIUS[corners] ?? RADIUS.soft
  const ink = inkOn(accent)
  const tokens: Record<string, string> = {
    // тема направления
    '--lp-accent': accent, '--lp-ink': ink, '--lp-display': cssFamily(faces.display), '--lp-text-face': cssFamily(faces.text), '--lp-label-face': cssFamily(faces.label),
    '--lp-display-weight': String(faces.weight), '--lp-r-button': button, '--lp-r-card': card,
    // поверхности и текст (тёмная тема)
    // фон темнее окон приложения (#141414 на скриншотах), чтобы кадр отделялся без рамки и тени (2026-12-03)
    '--lp-surface': palette?.background ?? '#0a0a0a', '--lp-raised': palette?.surface ?? '#101010', '--lp-text': palette?.text ?? '#f2f2f2',
    '--lp-muted': palette ? 'color-mix(in srgb, var(--lp-text) 65%, var(--lp-surface))' : 'rgb(255 255 255 / 0.65)',
    '--lp-subtle': palette ? 'color-mix(in srgb, var(--lp-text) 55%, var(--lp-surface))' : 'rgb(255 255 255 / 0.55)',
    '--lp-border': palette ? 'color-mix(in srgb, var(--lp-text) 18%, var(--lp-surface))' : 'rgb(255 255 255 / 0.12)',
    '--lp-border-soft': palette ? 'color-mix(in srgb, var(--lp-text) 10%, var(--lp-surface))' : 'rgb(255 255 255 / 0.08)',
    '--lp-fill': palette ? 'color-mix(in srgb, var(--lp-support) 12%, var(--lp-surface))' : 'rgb(255 255 255 / 0.03)',
    '--lp-support': palette?.support ?? '#f2f2f2',
    // глубина (2026-12-02): свечение акцента за главным кадром и тень кадров
    '--lp-glow': 'color-mix(in srgb, var(--lp-accent) 28%, transparent)', '--lp-shadow': '0 40px 120px rgb(0 0 0 / 0.5)',
    // шкала шрифтов и ритм
    '--lp-fs-hero': '72px', '--lp-fs-hero-lg': '88px', '--lp-fs-h2': '48px', '--lp-fs-h2-lg': '48px', '--lp-fs-h3': '20px', '--lp-fs-statement': '36px', '--lp-fs-lead': '18px', '--lp-fs-body': '16px', '--lp-fs-small': '13px', '--lp-fs-label': '12px',
    '--lp-max': '1200px', '--lp-gutter': '40px', '--lp-section-y': '128px', '--lp-gap': '64px',
    // токены shadcn: компоненты ui внутри Page берут тему направления
    '--background': 'var(--lp-surface)', '--foreground': 'var(--lp-text)', '--card': 'var(--lp-raised)', '--card-foreground': 'var(--lp-text)', '--muted': 'var(--lp-fill)', '--muted-foreground': 'var(--lp-muted)',
    '--primary': accent, '--primary-foreground': ink, '--line': 'var(--lp-border)', '--radius': card, '--font-sans': 'var(--lp-text-face)',
  }
  return <div style={{ ...(tokens as CSSProperties), fontFamily: 'var(--lp-text-face)' }} className="lp-page min-h-screen w-full [overflow-x:clip] bg-[var(--lp-surface)] text-[var(--lp-text)] antialiased"><style>{PHONE}</style>{children}</div>
}

/** Контейнер секции: единая ширина и вертикальный ритм; внутри — любая из секций набора */
// Один фон на всю страницу (владелец 2026-12-02): raised больше не красит секцию и не чертит линий, секции разделяет воздух.
// tone accent (2026-12-02): секция на фоне акцента, текст цветом --lp-ink; одна такая на страницу — пятно, которое запоминается
export function Section({ children, tone = 'plain', flush = false }: { children: ReactNode; tone?: 'plain' | 'raised' | 'accent'; flush?: boolean }) {
  return <section className={tone === 'raised' ? '' : tone === 'accent' ? 'bg-[var(--lp-accent)] text-[var(--lp-ink)]' : ''}><div className={`mx-auto w-full max-w-[var(--lp-max)] px-[var(--lp-gutter)] pb-[var(--lp-section-y)] ${flush ? 'pt-0' : 'pt-[var(--lp-section-y)]'}`}>{children}</div></section>
}

// Шкала по рефам мудборда (Linear, Raycast, Claude; 2026-12-02): h1 88, h2 48 с плотным межстрочным и трекингом −2%, h3 20 текстовым шрифтом, текст 16–18, отбивка 128
export const display = 'font-[family-name:var(--lp-display)] [font-weight:var(--lp-display-weight)] tracking-[-0.02em] leading-[1.04] [text-wrap:balance]'
export const subhead = 'font-[family-name:var(--lp-text-face)] text-[length:var(--lp-fs-h3)] font-semibold tracking-[-0.01em] leading-snug'
export const label = 'font-[family-name:var(--lp-label-face)] text-[length:var(--lp-fs-label)] uppercase tracking-[0.12em] text-[var(--lp-subtle)]'

/** Кадр продукта: картинка из ассетов страницы в рамке 1 px; без картинки — пустая рамка */
// window — подпись в строке окна (адрес или название, как у Doop): снимок продукта читается как живое приложение, а не картинка
// glow — мягкое пятно акцента за кадром (главный кадр hero): кадр перестаёт быть плоской картинкой на чёрном
// crop — кадр строго 16:10 с обрезкой снизу и справа: два кадра рядом (Duo) встают ровно
export function Frame({ image, alt = '', ratio = '16 / 10', window, glow = false, crop = false }: { image?: string; alt?: string; ratio?: string; window?: string; glow?: boolean; crop?: boolean }) {
  // кадр без строки окна (2026-12-03): скриншот уже несёт окно приложения, поэтому без обводки, тени и подложки;
  // от страницы его отделяет фон темнее окна (--lp-surface)
  const bare = Boolean(image) && !window
  const frame = (
    <div className={`lp-frame relative w-full overflow-hidden ${bare ? '' : 'border border-[var(--lp-border)] bg-[var(--lp-raised)]'}`} style={{ borderRadius: 'var(--lp-r-card)', aspectRatio: image || window ? undefined : ratio, boxShadow: bare ? undefined : 'var(--lp-shadow)' }}>
      {window ? (
        <div className="relative flex h-10 items-center border-b border-[var(--lp-border)] px-4">
          <span className="flex gap-2" aria-hidden>{[0, 1, 2].map((dot) => <span key={dot} className="size-3 rounded-full bg-[var(--lp-border)]" />)}</span>
          <span className="absolute inset-x-0 text-center font-[family-name:var(--lp-label-face)] text-[length:var(--lp-fs-small)] text-[var(--lp-subtle)]">{window}</span>
        </div>
      ) : null}
      {image ? <img src={image} alt={alt} className={crop ? 'block aspect-[16/10] w-full object-cover object-left-top' : 'block h-auto w-full'} /> : null}
    </div>
  )
  if (!glow) return frame
  return (
    <div className="relative w-full">
      <div aria-hidden className="pointer-events-none absolute -inset-x-[8%] -top-[12%] bottom-[20%] blur-[90px]" style={{ background: 'radial-gradient(ellipse at 50% 40%, var(--lp-glow), transparent 70%)' }} />
      {frame}
    </div>
  )
}

/** Главная кнопка: акцент направления, текст — самый контрастный на нём */
export function PrimaryButton({ children }: { children: ReactNode }) {
  return <span className="inline-flex h-11 items-center px-6 text-[length:var(--lp-fs-small)] font-medium" style={{ borderRadius: 'var(--lp-r-button)', backgroundColor: 'var(--lp-accent)', color: 'var(--lp-ink)' }}>{children}</span>
}
