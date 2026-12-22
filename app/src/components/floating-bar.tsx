import { useDragging } from '@/lib/drag-state'
import { useLayoutEffect, useState, type ReactNode } from 'react'
import { Island } from '@/components/ui/island'
import { useContentCenter } from '@/lib/use-content-center'

// Центр свободной части области слева от панели агента. Панель прижата к правому краю и в узком окне ложится поверх ленты —
// тогда панель действий встаёт по центру того, что осталось, иначе наезжает на кнопки агента (Actions, модель).
// null — панели нет или это плавающее окно агента: его таскают куда угодно, центр оно не двигает
function useCenterBesideAgent(): number | null {
  const [center, setCenter] = useState<number | null>(null)
  useLayoutEffect(() => {
    let panel: HTMLElement | null = null
    const observer = new ResizeObserver(() => burst())
    const read = () => {
      const next = document.querySelector<HTMLElement>('[data-agent-panel]')
      if (next !== panel) {
        if (panel) observer.unobserve(panel)
        panel = next
        if (panel) observer.observe(panel)
      }
      const area = document.querySelector<HTMLElement>('[data-slot="sidebar-inset"]')?.getBoundingClientRect()
      const p = panel?.getBoundingClientRect()
      const docked = area && p && p.width > 0 && p.left > area.left + 160 && p.right >= area.right - 24
      setCenter(docked ? area.left + (p.left - 8 - area.left) / 2 : null)
    }
    // панель выезжает анимацией, а размер и сдвиг не всегда будят наблюдателя: после любой перемены читаем каждый кадр ~0,8 с
    let frame = 0
    const burst = () => {
      cancelAnimationFrame(frame)
      const until = performance.now() + 800
      const tick = () => { read(); if (performance.now() < until) frame = requestAnimationFrame(tick) }
      tick()
    }
    read()
    const watcher = new MutationObserver(() => { if (!!document.querySelector('[data-agent-panel]') !== !!panel) burst() })
    watcher.observe(document.body, { childList: true, subtree: true })
    window.addEventListener('resize', burst)
    return () => { cancelAnimationFrame(frame); observer.disconnect(); watcher.disconnect(); window.removeEventListener('resize', burst) }
  }, [])
  return center
}

// Плавающая панель внизу по центру ОСНОВНОЙ области (центр — useContentCenter, с поправкой на панель агента).
// Действия / выделение. Одна на экране: пока что-то выделено, на месте панели действий стоит панель выделения — их показывает
// вызывающий, слой общий (--z-toolbar)
export function FloatingBar({ label, children }: { label: string; children: ReactNode }) {
  const areaCenter = useContentCenter()
  const besideAgent = useCenterBesideAgent()
  if (useDragging()) return null // пока тащат плитку, панели не мешают
  const center = besideAgent ?? areaCenter
  return (
    <Island role="toolbar" aria-label={label} style={center === null ? undefined : { left: center }} className="fixed bottom-4 left-1/2 z-(--z-toolbar) -translate-x-1/2 text-sm text-popover-foreground">
      {children}
    </Island>
  )
}
