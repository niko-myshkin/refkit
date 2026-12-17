import { Frame, PrimaryButton, Section, display, label, subhead } from './page'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'

// Выбранный леттеринг бренда: тёмные буквы на прозрачном фоне, маской красятся в акцент направления (владелец 2026-12-02)
function Wordmark({ src, name, height }: { src: string; name: string; height: string }) {
  return (
    <span role="img" aria-label={name} className="relative inline-block">
      <img src={src} alt="" aria-hidden className="block w-auto opacity-0" style={{ height }} />
      <span aria-hidden className="absolute inset-0" style={{ backgroundColor: 'var(--lp-accent)', maskImage: `url("${src}")`, WebkitMaskImage: `url("${src}")`, maskSize: 'contain', WebkitMaskSize: 'contain', maskRepeat: 'no-repeat', WebkitMaskRepeat: 'no-repeat', maskPosition: 'left center', WebkitMaskPosition: 'left center' }} />
    </span>
  )
}

export interface HeaderProps {
  /** Название продукта словом, как в брифе */
  name: string
  /** Выбранный леттеринг бренда (assets.<имя>), если он дан ассетом: стоит вместо имени словом */
  logo?: string
  /** Короткая строка справа: чем является продукт */
  tagline?: string
}
export function Header({ name, logo, tagline }: HeaderProps) {
  return (
    <header>
      <div className="mx-auto flex h-16 max-w-[var(--lp-max)] items-center justify-between px-[var(--lp-gutter)]">
        {logo ? <Wordmark src={logo} name={name} height="26px" /> : <span className={`${display} text-[length:var(--lp-fs-h3)]`}>{name}</span>}
        {tagline ? <span className="hidden text-[length:var(--lp-fs-small)] text-[var(--lp-subtle)] sm:inline">{tagline}</span> : null}
      </div>
    </header>
  )
}

export interface HeroProps {
  /** Композиция: center (текст по центру над кадром), split (текст рядом с кадром) или left (крупный текст слева над кадром) */
  layout: 'center' | 'split' | 'left'
  headline: string
  /** Вторая фраза заголовка приглушённым цветом, как у Doop («Approve it once. The rest runs itself.») */
  headlineMuted?: string
  sub: string
  /** Текст главной кнопки */
  cta: string
  /** Кадр продукта: картинка из assets, например assets.img1; без неё пустая рамка */
  image?: string
  imageAlt?: string
  /** Подпись в строке окна над кадром (адрес или название холста); без неё кадр без рамки окна */
  imageWindow?: string
  /** Небольшая надпись над заголовком */
  kicker?: string
  /** Куда ведёт главная кнопка, например ссылка на репозиторий; без неё — к форме внизу */
  href?: string
}
// вторая фраза заголовка цвета акцента во всех заголовках (решение Николая 2026-12-03)
const Muted = ({ text }: { text?: string; accent?: boolean }) => text ? <> <span className="text-[var(--lp-accent)]">{text}</span></> : null
export function Hero({ layout, headline, headlineMuted, sub, cta, image, imageAlt, imageWindow, kicker, href = '#request' }: HeroProps) {
  const text = (
    <div className={layout === 'center' ? 'mx-auto max-w-[820px] text-center' : 'max-w-[760px]'}>
      {kicker ? <p className={`${label} mb-6`}>{kicker}</p> : null}
      <h1 className={`${display} ${layout === 'left' ? 'text-[length:var(--lp-fs-hero-lg)]' : 'text-[length:var(--lp-fs-hero)]'}`}>{headline}<Muted text={headlineMuted} accent /></h1>
      <p className={`mt-6 text-[length:var(--lp-fs-lead)] leading-relaxed text-[var(--lp-muted)] ${layout === 'center' ? 'mx-auto max-w-[620px]' : 'max-w-[560px]'}`}>{sub}</p>
      <div className="mt-9"><a href={href} className="inline-block no-underline"><PrimaryButton>{cta}</PrimaryButton></a></div>
    </div>
  )
  // left (2026-12-02): заголовок во всю ширину, под ним подпись и кнопка, ниже кадр со свечением акцента — как на обложке Refkit
  const left = (
    <div className="flex flex-col gap-[var(--lp-gap)]">
      <div>
        {kicker ? <p className={`${label} mb-6`}>{kicker}</p> : null}
        <h1 className={`${display} max-w-[1100px] text-[length:var(--lp-fs-hero-lg)] !leading-[1.0] tracking-[-0.025em]`}>{headline}<Muted text={headlineMuted} accent /></h1>
        <p className="mt-8 max-w-[560px] text-[length:var(--lp-fs-lead)] leading-relaxed text-[var(--lp-muted)]">{sub}</p>
        <div className="mt-9"><a href={href} className="inline-block no-underline"><PrimaryButton>{cta}</PrimaryButton></a></div>
      </div>
      {image ? <Frame image={image} alt={imageAlt} window={imageWindow} glow /> : null}
    </div>
  )
  return (
    <Section>
      {layout === 'split'
        ? <div className="grid grid-cols-1 md:grid-cols-[1fr_1.15fr] items-center gap-[var(--lp-gap)]">{text}<Frame image={image} alt={imageAlt} window={imageWindow} glow /></div>
        : layout === 'left' ? left
        : <div className="flex flex-col gap-[var(--lp-gap)]">{text}{image ? <Frame image={image} alt={imageAlt} window={imageWindow} glow /> : null}</div>}
    </Section>
  )
}

export interface StepsProps {
  title: string
  /** Ровно три шага: название и одна строка, без картинок */
  items: Array<{ title: string; text: string }>
  /** Один широкий кадр продукта под лентой шагов; без него секция остаётся лентой */
  image?: string
  imageAlt?: string
  /** Подпись в строке окна над кадром */
  imageWindow?: string
  kicker?: string
}
// Ритм страницы (2026-12-02): hero и шаги на основном фоне, Wide приподнят, финальная строка на акценте
export function Steps({ title, items, image, imageAlt, imageWindow, kicker }: StepsProps) {
  return (
    <Section>
      {kicker ? <p className={`${label} mb-5`}>{kicker}</p> : null}
      <h2 className={`${display} max-w-[760px] text-[length:var(--lp-fs-h2)]`}>{title}</h2>
      <div className="mt-14 grid grid-cols-1 gap-8 md:grid-cols-3">
        {items.map((item, at) => (
          <div key={item.title} className="flex flex-col gap-4">
            <div className="flex items-center gap-3"><span className="font-[family-name:var(--lp-label-face)] text-[length:var(--lp-fs-small)] text-[var(--lp-subtle)]">{String(at + 1).padStart(2, '0')}</span></div>
            <h3 className={subhead}>{item.title}</h3>
            <p className="text-[length:var(--lp-fs-body)] leading-relaxed text-[var(--lp-muted)]">{item.text}</p>
          </div>
        ))}
      </div>
      {image ? <div className="mt-16"><Frame image={image} alt={imageAlt} window={imageWindow} /></div> : null}
    </Section>
  )
}

export interface SplitProps {
  title: string
  /** Два-три коротких тезиса */
  points: string[]
  /** Честная оговорка под тезисами, мелким шрифтом */
  note?: string
  image?: string
  imageAlt?: string
  /** С какой стороны кадр */
  imageSide: 'left' | 'right'
  /** Подпись в строке окна над кадром; без неё кадр без рамки окна */
  imageWindow?: string
  /** Вторая фраза заголовка приглушённым цветом */
  titleMuted?: string
  kicker?: string
}
export function Split({ title, titleMuted, points, note, image, imageAlt, imageSide, imageWindow, kicker }: SplitProps) {
  const frame = <Frame image={image} alt={imageAlt} window={imageWindow} />
  const text = (
    <div className="max-w-[460px]">
      {kicker ? <p className={`${label} mb-5`}>{kicker}</p> : null}
      <h2 className={`${display} text-[length:var(--lp-fs-h2)]`}>{title}<Muted text={titleMuted} /></h2>
      <ul className="mt-8 flex flex-col gap-4">{points.map((point) => <li key={point} className="text-[length:var(--lp-fs-body)] leading-relaxed text-[var(--lp-muted)]">{point}</li>)}</ul>
      {note ? <p className="mt-6 text-[length:var(--lp-fs-small)] text-[var(--lp-subtle)]">{note}</p> : null}
    </div>
  )
  // текст всегда первым в DOM: на телефоне заголовок над кадром; кадр слева ставится порядком и получает ту же широкую колонку
  return <Section><div className={`grid grid-cols-1 items-center gap-[var(--lp-gap)] ${imageSide === 'left' ? 'lg:grid-cols-[7fr_5fr]' : 'lg:grid-cols-[5fr_7fr]'}`}>{text}<div className={imageSide === 'left' ? 'lg:order-first' : ''}>{frame}</div></div></Section>
}

export interface WideProps {
  title: string
  /** Одна-две строки под заголовком */
  text?: string
  image?: string
  imageAlt?: string
  /** Подпись в строке окна над кадром; без неё кадр без рамки окна */
  imageWindow?: string
  /** Вторая фраза заголовка приглушённым цветом */
  titleMuted?: string
  /** До трёх коротких «что умеет» под кадром: название и одна строка (как у Doop под «Bring your own agent») */
  items?: Array<{ title: string; text: string }>
  kicker?: string
}
/** Главная функция крупно: текст сверху в две колонки, кадр на всю ширину под ним, под кадром до трёх пунктов */
export function Wide({ title, titleMuted, text, image, imageAlt, imageWindow, items = [], kicker }: WideProps) {
  return (
    <Section tone="raised">
      <div className="grid grid-cols-1 md:grid-cols-2 items-end gap-[var(--lp-gap)]">
        <div>
          {kicker ? <p className={`${label} mb-5`}>{kicker}</p> : null}
          <h2 className={`${display} text-[length:var(--lp-fs-h2-lg)]`}>{title}<Muted text={titleMuted} /></h2>
        </div>
        {text ? <p className="max-w-[460px] text-[length:var(--lp-fs-lead)] leading-relaxed text-[var(--lp-muted)]">{text}</p> : null}
      </div>
      <div className="mt-14"><Frame image={image} alt={imageAlt} window={imageWindow} /></div>
      {items.length ? (
        <div className="mt-10 grid grid-cols-1 gap-8 md:grid-cols-3">
          {items.slice(0, 3).map((item) => <div key={item.title}><h3 className="text-[length:var(--lp-fs-body)] font-medium">{item.title}</h3><p className="mt-2 text-[length:var(--lp-fs-body)] leading-relaxed text-[var(--lp-muted)]">{item.text}</p></div>)}
        </div>
      ) : null}
    </Section>
  )
}

export interface DuoProps {
  title: string
  /** Вторая фраза заголовка приглушённым цветом */
  titleMuted?: string
  /** Одна-две строки справа от заголовка */
  text?: string
  /** Левый кадр (обычно окно продукта) и подпись его окна */
  image: string
  imageWindow?: string
  /** Правый кадр (обычно терминал агента) и подпись его окна */
  side: string
  sideWindow?: string
  /** До трёх пунктов под кадрами: название и одна строка */
  items?: Array<{ title: string; text: string }>
  kicker?: string
}
/** Два кадра рядом — продукт и агент, который к нему подключён (как «Bring your own agent» у Doop): заголовок слева, текст справа, кадры, три пункта */
export function Duo({ title, titleMuted, text, image, imageWindow, side, sideWindow, items = [], kicker }: DuoProps) {
  return (
    <Section>
      <div className="grid grid-cols-1 md:grid-cols-[7fr_5fr] items-end gap-[var(--lp-gap)]">
        <div>
          {kicker ? <p className={`${label} mb-5`}>{kicker}</p> : null}
          <h2 className={`${display} text-[length:var(--lp-fs-h2-lg)]`}>{title}<Muted text={titleMuted} /></h2>
        </div>
        {text ? <p className="max-w-[460px] text-[length:var(--lp-fs-lead)] leading-relaxed text-[var(--lp-muted)]">{text}</p> : null}
      </div>
      <div className="mt-14 grid grid-cols-1 items-start gap-6 md:grid-cols-2"><Frame image={image} window={imageWindow} crop /><Frame image={side} window={sideWindow} crop /></div>
      {items.length ? (
        <div className="mt-10 grid grid-cols-1 gap-8 md:grid-cols-3">
          {items.slice(0, 3).map((item) => <div key={item.title}><h3 className="text-[length:var(--lp-fs-body)] font-medium">{item.title}</h3><p className="mt-2 text-[length:var(--lp-fs-body)] leading-relaxed text-[var(--lp-muted)]">{item.text}</p></div>)}
        </div>
      ) : null}
    </Section>
  )
}

export interface StatementProps {
  /** Одна широкая строка из коротких фактов, разделённых « · » */
  text: string
  kicker?: string
  /** Фон: raised (по умолчанию) или accent — строка на цвете акцента; accent не больше одного раза на страницу */
  tone?: 'raised' | 'accent'
}
export function Statement({ text, kicker, tone = 'raised' }: StatementProps) {
  return (
    <Section tone={tone}>
      {kicker ? <p className={tone === 'accent' ? `${label} mb-5 !text-current opacity-70` : `${label} mb-5`}>{kicker}</p> : null}
      <p className={`${display} max-w-[1000px] text-[length:var(--lp-fs-statement)] !leading-[1.25]`}>{text}</p>
    </Section>
  )
}

export interface CtaProps {
  title: string
  /** Поля формы запроса: подпись и подсказка (макет формы; у страницы без сервера отправки нет, тогда используй href) */
  fields?: Array<{ label: string; placeholder: string }>
  button: string
  /** Честная строка под кнопкой: это запрос, а не регистрация */
  note?: string
  /** Если задан, кнопка становится настоящей ссылкой (например mailto:…), а поля формы не рисуются */
  href?: string
}
export function Cta({ title, fields = [], button, note, href }: CtaProps) {
  // Без полей формы — по центру: заголовок, кнопка, строка под ней (кнопка не уезжает в угол под длинный заголовок)
  if (!fields.length || href) return (
    <Section>
      <div id="request" className="mx-auto flex max-w-[820px] flex-col items-center gap-8 text-center">
        <h2 className={`${display} text-[length:var(--lp-fs-h2-lg)]`}>{title}</h2>
        {href ? <a href={href} className="inline-block no-underline"><PrimaryButton>{button}</PrimaryButton></a> : <PrimaryButton>{button}</PrimaryButton>}
        {note ? <p className="text-[length:var(--lp-fs-small)] text-[var(--lp-subtle)]">{note}</p> : null}
      </div>
    </Section>
  )
  return (
    <Section>
      <div id="request" className="grid grid-cols-1 md:grid-cols-2 items-end gap-[var(--lp-gap)]">
        <h2 className={`${display} text-[length:var(--lp-fs-h2-lg)]`}>{title}</h2>
        <div className="flex flex-col gap-5">
          {href ? null : fields.map((field) => (
            <label key={field.label} className="flex flex-col gap-2"><span className="text-[length:var(--lp-fs-small)] text-[var(--lp-muted)]">{field.label}</span><span className="flex h-12 items-center border border-[var(--lp-border)] bg-[var(--lp-fill)] px-4 text-[length:var(--lp-fs-body)] text-[var(--lp-subtle)]" style={{ borderRadius: 'var(--lp-r-button)' }}>{field.placeholder}</span></label>
          ))}
          <div>{href ? <a href={href} className="inline-block no-underline"><PrimaryButton>{button}</PrimaryButton></a> : <PrimaryButton>{button}</PrimaryButton>}</div>
          {note ? <p className="text-[length:var(--lp-fs-small)] text-[var(--lp-subtle)]">{note}</p> : null}
        </div>
      </div>
    </Section>
  )
}

export interface AgentsProps {
  title: string
  /** Вторая фраза заголовка цветом акцента, например названия агентов («Claude Code or Codex.») */
  titleMuted?: string
  /** Одна-две строки: как агент подключается и чей это аккаунт */
  text?: string
  /** Названия агентов; на странице не рисуются плашками (2026-12-03), оставлены для совместимости */
  items?: string[]
  /** Честная оговорка: что не проверено */
  note?: string
}
/** «Работает с»: обычная секция без кадра — заголовок в две фразы слева, абзац справа, как шапка Wide (2026-12-03: плашки-кнопки сняты) */
export function Agents({ title, titleMuted, text, note }: AgentsProps) {
  return (
    <Section>
      <div className="grid grid-cols-1 md:grid-cols-2 items-end gap-[var(--lp-gap)]">
        <h2 className={`${display} text-[length:var(--lp-fs-h2-lg)]`}>{title}<Muted text={titleMuted} /></h2>
        <div className="max-w-[460px]">
          {text ? <p className="text-[length:var(--lp-fs-lead)] leading-relaxed text-[var(--lp-muted)]">{text}</p> : null}
          {note ? <p className="mt-4 text-[length:var(--lp-fs-small)] text-[var(--lp-subtle)]">{note}</p> : null}
        </div>
      </div>
    </Section>
  )
}

export interface FaqProps {
  title: string
  /** 4–8 вопросов; ответы только по фактам из входов */
  items: Array<{ question: string; answer: string }>
}
/** Вопросы и ответы: каждый раскрывается сам (Collapsible из shadcn держит состояние внутри, обработчики не нужны) */
export function Faq({ title, items }: FaqProps) {
  return (
    <Section>
      <div className="grid grid-cols-1 md:grid-cols-[5fr_7fr] items-start gap-[var(--lp-gap)]">
        <h2 className={`${display} max-w-[460px] text-[length:var(--lp-fs-h2)]`}>{title}</h2>
        <div className="flex flex-col">
          {items.map((item) => (
            <Collapsible key={item.question} className="group py-4">
              <CollapsibleTrigger className="flex w-full cursor-pointer items-center justify-between gap-6 text-left text-[length:var(--lp-fs-lead)]">{item.question}<span aria-hidden className="text-[var(--lp-subtle)] transition-transform group-data-[state=open]:rotate-45">+</span></CollapsibleTrigger>
              <CollapsibleContent><p className="mt-4 max-w-[640px] text-[length:var(--lp-fs-body)] leading-relaxed text-[var(--lp-muted)]">{item.answer}</p></CollapsibleContent>
            </Collapsible>
          ))}
        </div>
      </div>
    </Section>
  )
}

export interface FooterProps {
  name: string
  /** Тот же леттеринг, что в Header */
  logo?: string
  tagline?: string
}
export function Footer({ name, logo, tagline }: FooterProps) {
  return (
    <footer>
      <div className="mx-auto flex h-20 max-w-[var(--lp-max)] items-center justify-between px-[var(--lp-gutter)]">{logo ? <Wordmark src={logo} name={name} height="22px" /> : <span className={`${display} text-[length:var(--lp-fs-lead)]`}>{name}</span>}{tagline ? <span className="hidden text-[length:var(--lp-fs-small)] text-[var(--lp-subtle)] sm:inline">{tagline}</span> : null}</div>
    </footer>
  )
}
