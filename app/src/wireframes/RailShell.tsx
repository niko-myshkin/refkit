import { createContext, useCallback, useContext, useEffect, useState, type ComponentProps } from 'react'
import { SidebarProvider } from '@/components/ui/sidebar'
import { roomy, useMinWidth } from '@/lib/breakpoints'

// Состояние рейки (открыта ли, какой ширины) живёт здесь, а не в LibraryWireframe: иначе каждое раскрытие
// перерисовывает всю ленту (замер 2026-11-01: ~550 мс главного потока). children приходят готовыми элементами,
// поэтому при смене состояния React их не пересчитывает — перерисовывается только рейка и её потребители.
const RailWidth = createContext<{ width: number; setWidth: (width: number) => void }>({ width: 224, setWidth: () => {} })
export const useRailWidth = () => useContext(RailWidth)

export function RailShell({ children, ...props }: Omit<ComponentProps<typeof SidebarProvider>, 'open' | 'onOpenChange' | 'style'>) {
  // pref — выбор владельца на широком окне, он и хранится. На узком окне (уже roomy) рейка сама свёрнута в иконки: развёрнутая она
  // отнимает у ленты столько, что остаётся одна узкая колонка. Открыл её там руками — держится, пока окно не пересечёт границу;
  // выбор на широком окне при этом не трогаем.
  const [pref, setPref] = useState(() => { try { return localStorage.getItem('refkit.rail') === 'open' } catch { return false } })
  const [width, setWidth] = useState(() => { try { return Math.min(360, Math.max(160, Number(localStorage.getItem('refkit.railWidth')) || 224)) } catch { return 224 } })
  const roomyScreen = useMinWidth(roomy)
  const [narrowOpen, setNarrowOpen] = useState(false)
  useEffect(() => setNarrowOpen(false), [roomyScreen])
  const open = roomyScreen ? pref : narrowOpen
  const setOpen = useCallback((next: boolean) => (roomyScreen ? setPref(next) : setNarrowOpen(next)), [roomyScreen])
  // --rail-w на <html> — для всего, что стоит рядом с рейкой (острова холста и т.п.)
  useEffect(() => {
    try { localStorage.setItem('refkit.rail', pref ? 'open' : 'closed'); localStorage.setItem('refkit.railWidth', String(width)) } catch { /* без памяти — по умолчанию */ }
  }, [pref, width])
  useEffect(() => {
    document.documentElement.style.setProperty('--rail-w', open ? `${width}px` : '56px')
  }, [open, width])
  return (
    <RailWidth.Provider value={{ width, setWidth }}>
      <SidebarProvider open={open} onOpenChange={setOpen} style={{ '--sidebar-width': `${width}px` } as React.CSSProperties} {...props}>{children}</SidebarProvider>
    </RailWidth.Provider>
  )
}
