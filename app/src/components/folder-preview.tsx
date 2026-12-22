import { useState } from 'react'
import { cn } from '@/lib/utils'
import { TileButton } from '@/components/tile'
import { PaperNote } from '@/components/paper-note'
import { CanvasCover } from '@/components/canvas-thumb'

// Превью папки с материалами: три последних листа стопкой в своих реальных пропорциях (владелец 2026-12-22). Иконки и эмодзи у такой папки нет —
// превью говорит само; пустая папка рисуется как раньше (SpaceTile с иконкой или эмодзи).
// Задние листы выглядывают из-за верхнего; при наведении разъезжаются.
export type PreviewItem = { id: string; title: string; image: string; ratio?: string; kind?: string; updatedAt?: number; thumbAt?: number; canvasBoxes?: Array<{ x: number; y: number; w: number; h: number; k: string }> }

// Область листа 68×70 (в cqw — долях ширины плитки), листы стоят по центру квадрата превью (владелец 2026-12-22). Лист вписывается целиком.
// Правило для крайних пропорций: лист выше 1:2,4 — показываем верх в рамке 1:2,4; низ гаснет в непрозрачный цвет карточки (сквозь верхний лист ничего не просвечивает), видно, что страница продолжается;
// шире 3:1 — рамка 3:1 (скрины шире 2,6:1 в библиотеке есть, 2:1 резало бы их по бокам).
const SLOT = { w: 68, h: 70, center: 50 } // 68, а не шире: при разъезде листы остаются внутри плашки плитки и не режутся её краями
const TALLEST = 1 / 2.4 // обычные экраны телефонов (≈1:2,17) показываются целиком
const WIDEST = 3
const parseRatio = (value?: string) => { const [w, h] = (value ?? '').split('/').map(Number); return w > 0 && h > 0 ? w / h : null }

function Sheet({ item, className, shadow }: { item: PreviewItem; className?: string; shadow: string }) {
  const [natural, setNatural] = useState<number | null>(null)
  // Пропорции берём из самой картинки, как только она загрузилась: в метаданных у части материалов их нет, у одного они неверны
  const real = natural ?? parseRatio(item.ratio) ?? 4 / 3
  const ratio = Math.min(WIDEST, Math.max(TALLEST, real))
  const width = Math.min(SLOT.w, SLOT.h * ratio)
  const height = width / ratio
  return (
    <span className={cn('absolute left-1/2 origin-center transition-transform duration-300 ease-out', shadow, className)}
      style={{ width: `${width}cqw`, height: `${height}cqw`, marginLeft: `${-width / 2}cqw`, top: `${SLOT.center - height / 2}cqw`, borderRadius: '2.4cqw' }}>
      <span className="absolute inset-0 overflow-hidden rounded-[inherit] bg-card">
        {item.image ? <img src={item.image} alt="" draggable={false} onLoad={(event) => setNatural(event.currentTarget.naturalWidth / event.currentTarget.naturalHeight)} className="absolute inset-0 size-full object-cover object-top" />
          : item.kind === 'canvas' ? <CanvasCover id={item.id} updatedAt={item.updatedAt} thumbAt={item.thumbAt} boxes={item.canvasBoxes} />
          : <PaperNote size="mini" title={item.title} />}
        {real < TALLEST && <span aria-hidden className="absolute inset-0 bg-gradient-to-b from-transparent from-60% to-card" />}
      </span>
      {/* Тонкая светлая обводка: тёмные листы не сливаются с фоном */}
      <span aria-hidden className="pointer-events-none absolute inset-0 rounded-[inherit] ring-1 ring-inset ring-white/20" />
    </span>
  )
}

function Stack({ items }: { items: PreviewItem[] }) {
  const [front, mid, back] = items
  return (
    <span className="@container absolute inset-0">
      {back && <Sheet item={back} shadow="shadow-[0_1cqw_4cqw_rgba(0,0,0,.35)]" className="[transform:translate(5cqw,-5cqw)_rotate(3deg)_scale(.9)] group-hover:[transform:translate(9cqw,-6cqw)_rotate(6deg)_scale(.9)]" />}
      {mid && <Sheet item={mid} shadow="shadow-[0_1cqw_5cqw_rgba(0,0,0,.45)]" className="[transform:translate(-4cqw,-3cqw)_rotate(-2.5deg)_scale(.95)] group-hover:[transform:translate(-8cqw,-4cqw)_rotate(-5.5deg)_scale(.95)]" />}
      {/* Верхний лист отбрасывает очень мягкую тень на нижние: стопка не слипается */}
      {front && <Sheet item={front} shadow="shadow-[0_1.5cqw_7cqw_rgba(0,0,0,.6)]" className="group-hover:[transform:translateY(-1.5cqw)]" />}
    </span>
  )
}

// Плитка папки с материалами. Подпись — только название
export function FolderPreviewTile({ name, items, onClick, className, over, buttonRef }: {
  name: string; items: PreviewItem[]; onClick: () => void; className?: string; over?: boolean; buttonRef?: React.Ref<HTMLButtonElement>
}) {
  return <TileButton buttonRef={buttonRef} over={over} onClick={onClick} preview={<Stack items={items.slice(0, 3)} />} title={name} centered className={cn('group', className)} />
}
