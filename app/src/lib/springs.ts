// Пружины для framer-motion строятся на токенах Fluid (lib/fluid/springs.ts, правило оттуда: вход — пружина без отскока
// (у самого большого яруса небольшой), выход — обычный твин на ярус быстрее; длительность руками не пишем, берём ярус).
// Здесь только имена, которыми пользуется приложение, и один ярус сверх Fluid — для окон, которые раскрываются из кнопки.
// Токены --ease-spring-* в index.css (CSS-переходы сайдбара и всплывающих слоёв) держим в тех же значениях.
import { spring } from '@/lib/fluid/springs'

export const springOpen = spring.slow
export const springClose = spring.slow.exit

// Ярус «окно из кнопки» (окно агента): крупнее slow, поэтому медленнее и без отскока; выход — твин на ярус быстрее.
// Проявление — отдельной быстрой пружиной, чтобы не мелькала полупрозрачная рамка
export const morph = {
  open: { scale: { type: 'spring', duration: 0.5, bounce: 0 }, opacity: { type: 'spring', duration: 0.25, bounce: 0 } },
  exit: { scale: { duration: 0.3, ease: 'easeInOut' }, opacity: { duration: 0.2, delay: 0.1, ease: 'easeIn' } },
} as const
