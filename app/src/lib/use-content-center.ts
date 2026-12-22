import { useLayoutEffect, useState } from 'react'

// Горизонтальный центр ОСНОВНОЙ области (не окна: слева боковая панель, она может быть любой ширины или свёрнута).
// Нужен всему, что стоит «по центру внизу» — плавающей панели и уведомлениям, иначе они разъезжаются. ResizeObserver срабатывает и во время анимации панели.
// Область каждый раз берём заново: если её узел пересоздали (горячая подмена модуля, смена экрана), старый отвалился от страницы и
// его rect — нули, центр улетал в 0 и панель ложилась на левую рейку. Нулевую ширину тоже не считаем: тогда остаётся центр окна из CSS
export function useContentCenter(): number | null {
  const [center, setCenter] = useState<number | null>(null)
  useLayoutEffect(() => {
    let area: HTMLElement | null = null
    const observer = new ResizeObserver(() => read())
    const read = () => {
      const next = document.querySelector<HTMLElement>('[data-slot="sidebar-inset"]')
      if (next !== area) {
        if (area) observer.unobserve(area)
        area = next
        if (area) observer.observe(area)
      }
      if (!area) { setCenter(null); return }
      const rect = area.getBoundingClientRect()
      setCenter(rect.width > 0 ? rect.left + rect.width / 2 : null)
    }
    read()
    // узел области подменили, а размер не изменился — ResizeObserver молчит; ловим по выпавшему из страницы узлу
    const watcher = new MutationObserver(() => { if (!area || !area.isConnected) read() })
    watcher.observe(document.body, { childList: true, subtree: true })
    window.addEventListener('resize', read)
    return () => { observer.disconnect(); watcher.disconnect(); window.removeEventListener('resize', read) }
  }, [])
  return center
}
